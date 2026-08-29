import { routeCaptionGeneration } from "./litellm";
import { CaptionChoice } from "../src/types";

export type JobStatus = "waiting" | "active" | "completed" | "failed" | "delayed";

export interface BullJobData {
  promptText?: string;
  cleanBase64?: string;
  mimeType?: string;
  humorStyle?: string;
  languageMode?: string;
  customPrompt?: string;
  excludeCaptions?: string[];
  imageBase64?: string;
  imageUrl?: string;
  userId?: string;
  clientIp?: string;
  priority?: number;
}

export interface BullJobResult {
  source: string;
  provider: string;
  model?: string;
  captions: CaptionChoice[];
  attempts?: number;
  handledByAccount?: string;
  latencyMs?: number;
}

export interface BullJob {
  id: string;
  name: string;
  data: BullJobData;
  status: JobStatus;
  progress: number; // 0 to 100
  returnvalue: BullJobResult | null;
  failedReason: string | null;
  attemptsMade: number;
  maxAttempts: number;
  timestamp: number;
  processedOn: number | null;
  finishedOn: number | null;
  durationMs: number | null;
  queuePosition: number;
  estimatedWaitMs: number;
}

export interface QueueTelemetry {
  isQueueEnabled: boolean;
  workerSpeedLimitJobsPerSec: number;
  workerIntervalMs: number;
  currentIncomingRateReqSec: number;
  workerProcessingRateJobsSec: number;
  waitingJobsCount: number;
  activeJobsCount: number;
  completedJobsCount: number;
  failedJobsCount: number;
  totalJobsReceived: number;
  totalJobsProcessed: number;
  avgWaitTimeMs: number;
  avgExecutionTimeMs: number;
  burstSmoothingRatio: string;
  activeWorkers: number;
  lastBurstTimestamp: string | null;
  lastBurstSize: number;
  recentJobs: Array<{
    id: string;
    status: JobStatus;
    queuePosition: number;
    estimatedWaitMs: number;
    humorStyle?: string;
    createdAt: string;
    processedAt?: string;
    finishedAt?: string;
    durationMs?: number;
    provider?: string;
  }>;
}

export class BullMQJobQueue {
  private waitingQueue: BullJob[] = [];
  private activeJobs: Map<string, BullJob> = new Map();
  private completedJobs: Map<string, BullJob> = new Map();
  private failedJobs: Map<string, BullJob> = new Map();

  // Controlled Worker Configuration (e.g. 5 jobs/sec = 200ms per job)
  private workerSpeedLimitJobsPerSec = 5; 
  private maxConcurrency = 3; 
  private workerTimer: NodeJS.Timeout | null = null;
  private isProcessing = false;

  // Rate tracking metrics (incoming bursts vs throttled execution)
  private incomingRequestTimestamps: number[] = [];
  private processedJobTimestamps: number[] = [];
  private executionLatencies: number[] = [];
  private waitLatencies: number[] = [];
  private totalJobsReceived = 0;
  private totalJobsProcessed = 0;
  private lastBurstTimestamp: string | null = null;
  private lastBurstSize = 0;

  constructor(speedLimit: number = 5) {
    this.workerSpeedLimitJobsPerSec = speedLimit;
    this.startWorkerLoop();

    // Periodic cleanup of old completed jobs (keep last 500)
    setInterval(() => this.pruneOldJobs(), 60 * 1000);
  }

  // Set worker rate limit (e.g., 5 jobs/sec)
  public setWorkerSpeedLimit(limit: number): void {
    this.workerSpeedLimitJobsPerSec = Math.max(1, Math.min(30, limit));
    this.restartWorkerLoop();
  }

  public getWorkerSpeedLimit(): number {
    return this.workerSpeedLimitJobsPerSec;
  }

  // Instantly push request into queue buffer and return BullJob metadata
  public add(name: string, data: BullJobData, opts?: { priority?: number; maxAttempts?: number }): BullJob {
    this.totalJobsReceived += 1;
    const now = Date.now();
    this.incomingRequestTimestamps.push(now);

    const jobId = `job_${now}_${Math.random().toString(36).substring(2, 8)}`;
    
    // Calculate position & wait estimate
    const position = this.waitingQueue.length + 1;
    const msPerJob = 1000 / this.workerSpeedLimitJobsPerSec;
    const estimatedWaitMs = Math.round(position * msPerJob);

    const job: BullJob = {
      id: jobId,
      name,
      data,
      status: "waiting",
      progress: 0,
      returnvalue: null,
      failedReason: null,
      attemptsMade: 0,
      maxAttempts: opts?.maxAttempts || 3,
      timestamp: now,
      processedOn: null,
      finishedOn: null,
      durationMs: null,
      queuePosition: position,
      estimatedWaitMs,
    };

    if (opts?.priority && opts.priority > 1) {
      // Insert with priority
      this.waitingQueue.unshift(job);
    } else {
      this.waitingQueue.push(job);
    }

    this.updateQueuePositions();
    return job;
  }

  // Get job by ID
  public getJob(jobId: string): BullJob | null {
    if (this.activeJobs.has(jobId)) return this.activeJobs.get(jobId)!;
    if (this.completedJobs.has(jobId)) return this.completedJobs.get(jobId)!;
    if (this.failedJobs.has(jobId)) return this.failedJobs.get(jobId)!;
    const waiting = this.waitingQueue.find((j) => j.id === jobId);
    if (waiting) return waiting;
    return null;
  }

  // Update dynamic positions for all waiting jobs
  private updateQueuePositions(): void {
    const msPerJob = 1000 / this.workerSpeedLimitJobsPerSec;
    for (let i = 0; i < this.waitingQueue.length; i++) {
      this.waitingQueue[i].queuePosition = i + 1;
      this.waitingQueue[i].estimatedWaitMs = Math.round((i + 1) * msPerJob);
    }
  }

  // Worker loop governed strictly by workerSpeedLimitJobsPerSec
  private startWorkerLoop(): void {
    if (this.workerTimer) {
      clearInterval(this.workerTimer);
    }

    // Interval derived from processing speed limit: 5 jobs/sec = 200ms per dispatch tick
    const intervalMs = Math.max(50, Math.floor(1000 / this.workerSpeedLimitJobsPerSec));

    this.workerTimer = setInterval(() => {
      this.tick();
    }, intervalMs);
  }

  private restartWorkerLoop(): void {
    this.startWorkerLoop();
  }

  private async tick(): Promise<void> {
    if (this.waitingQueue.length === 0) return;
    if (this.activeJobs.size >= this.maxConcurrency) return;

    // Pull exactly one job from Redis/Buffer at safe throttled speed
    const job = this.waitingQueue.shift();
    if (!job) return;

    this.updateQueuePositions();
    job.status = "active";
    job.processedOn = Date.now();
    job.progress = 15;
    this.activeJobs.set(job.id, job);

    const waitDuration = job.processedOn - job.timestamp;
    this.waitLatencies.push(waitDuration);
    if (this.waitLatencies.length > 200) this.waitLatencies.shift();

    // Process job in worker pool asynchronously
    this.processJob(job).catch((err) => {
      console.error(`Error processing queued job ${job.id}:`, err);
    });
  }

  // Execute job through LiteLLM multi-provider rotation
  private async processJob(job: BullJob): Promise<void> {
    const startExec = Date.now();
    job.attemptsMade += 1;
    job.progress = 40;

    try {
      let result: BullJobResult;

      if (job.name === "generate-captions") {
        const {
          promptText = "Generate funny viral meme captions",
          cleanBase64 = "",
          mimeType = "image/jpeg",
          humorStyle = "desi_hinglish",
          languageMode = "mixed",
          excludeCaptions = [],
        } = job.data;

        job.progress = 60;
        const llmResult = await routeCaptionGeneration({
          promptText,
          cleanBase64,
          mimeType,
          humorStyle,
          languageMode,
          excludeCaptions,
        });

        job.progress = 90;
        result = {
          source: llmResult.source || "litellm-router",
          provider: llmResult.provider || "google",
          model: (llmResult as any).model || "gemini-2.5-flash",
          captions: llmResult.captions,
          attempts: job.attemptsMade,
          handledByAccount: (llmResult as any).handledByAccount || "5-Key Account Pool",
          latencyMs: Date.now() - startExec,
        };
      } else {
        // Generic job placeholder
        result = {
          source: "bullmq-worker",
          provider: "liteLLM-smooth-stream",
          captions: [],
          latencyMs: Date.now() - startExec,
        };
      }

      // Mark Job Completed
      job.status = "completed";
      job.progress = 100;
      job.returnvalue = result;
      job.finishedOn = Date.now();
      job.durationMs = job.finishedOn - (job.processedOn || startExec);

      this.activeJobs.delete(job.id);
      this.completedJobs.set(job.id, job);

      this.totalJobsProcessed += 1;
      this.processedJobTimestamps.push(Date.now());
      this.executionLatencies.push(job.durationMs);
      if (this.executionLatencies.length > 200) this.executionLatencies.shift();
    } catch (err: any) {
      if (job.attemptsMade < job.maxAttempts) {
        // Retry job
        job.status = "waiting";
        job.progress = 0;
        this.activeJobs.delete(job.id);
        this.waitingQueue.unshift(job);
        this.updateQueuePositions();
      } else {
        // Mark failed
        job.status = "failed";
        job.progress = 0;
        job.failedReason = err.message || "Execution error in BullMQ worker";
        job.finishedOn = Date.now();
        job.durationMs = job.finishedOn - (job.processedOn || startExec);

        this.activeJobs.delete(job.id);
        this.failedJobs.set(job.id, job);
      }
    }
  }

  // Simulate a heavy request burst (30-50 req/sec) to demonstrate queue flattening
  public simulateBurst(count: number = 40): {
    burstSize: number;
    queuedJobs: Array<{ jobId: string; queuePosition: number; estimatedWaitMs: number; status: number }>;
    telemetry: QueueTelemetry;
  } {
    const burstCount = Math.max(10, Math.min(100, count));
    const now = Date.now();
    this.lastBurstTimestamp = new Date().toISOString();
    this.lastBurstSize = burstCount;

    const queuedJobs: Array<{ jobId: string; queuePosition: number; estimatedWaitMs: number; status: number }> = [];

    const humorStyles = ["desi_hinglish", "roast", "relatable", "tech", "bollywood", "brainrot"];

    // Push burstCount jobs into BullMQ buffer in instantaneous succession (< 5ms)
    for (let i = 0; i < burstCount; i++) {
      const humorStyle = humorStyles[i % humorStyles.length];
      const job = this.add("generate-captions", {
        humorStyle,
        languageMode: "mixed",
        customPrompt: `Simulated Burst User #${i + 1}`,
        excludeCaptions: [],
      });

      queuedJobs.push({
        jobId: job.id,
        queuePosition: job.queuePosition,
        estimatedWaitMs: job.estimatedWaitMs,
        status: 202, // 202 Accepted
      });
    }

    return {
      burstSize: burstCount,
      queuedJobs,
      telemetry: this.getTelemetry(),
    };
  }

  // Calculate live telemetry
  public getTelemetry(): QueueTelemetry {
    const now = Date.now();
    // Prune timestamp windows for 5-second rolling average
    this.incomingRequestTimestamps = this.incomingRequestTimestamps.filter((t) => now - t < 5000);
    this.processedJobTimestamps = this.processedJobTimestamps.filter((t) => now - t < 5000);

    const incomingRate = Math.round((this.incomingRequestTimestamps.length / 5) * 10) / 10;
    const workerRate = Math.min(
      this.workerSpeedLimitJobsPerSec,
      Math.round((this.processedJobTimestamps.length / 5) * 10) / 10
    );

    const avgWait = this.waitLatencies.length > 0
      ? Math.round(this.waitLatencies.reduce((a, b) => a + b, 0) / this.waitLatencies.length)
      : Math.round(1000 / this.workerSpeedLimitJobsPerSec);

    const avgExec = this.executionLatencies.length > 0
      ? Math.round(this.executionLatencies.reduce((a, b) => a + b, 0) / this.executionLatencies.length)
      : 320;

    const smoothingRatio = incomingRate > 0 && workerRate > 0
      ? `Burst ${incomingRate} req/s ➔ Flattened to ${workerRate} jobs/s (${Math.round((incomingRate / Math.max(1, workerRate)) * 10) / 10}x smoothing)`
      : `Burst 30-50 req/s ➔ Throttled to ${this.workerSpeedLimitJobsPerSec} jobs/s steady stream`;

    // Extract recent jobs for live inspection
    const recent: BullJob[] = [
      ...Array.from(this.activeJobs.values()),
      ...this.waitingQueue.slice(0, 10),
      ...Array.from(this.completedJobs.values()).slice(-15),
    ].slice(0, 25);

    return {
      isQueueEnabled: true,
      workerSpeedLimitJobsPerSec: this.workerSpeedLimitJobsPerSec,
      workerIntervalMs: Math.round(1000 / this.workerSpeedLimitJobsPerSec),
      currentIncomingRateReqSec: incomingRate,
      workerProcessingRateJobsSec: workerRate > 0 ? workerRate : (this.activeJobs.size > 0 ? this.workerSpeedLimitJobsPerSec : 0),
      waitingJobsCount: this.waitingQueue.length,
      activeJobsCount: this.activeJobs.size,
      completedJobsCount: this.completedJobs.size,
      failedJobsCount: this.failedJobs.size,
      totalJobsReceived: this.totalJobsReceived,
      totalJobsProcessed: this.totalJobsProcessed,
      avgWaitTimeMs: avgWait,
      avgExecutionTimeMs: avgExec,
      burstSmoothingRatio: smoothingRatio,
      activeWorkers: Math.max(1, this.activeJobs.size),
      lastBurstTimestamp: this.lastBurstTimestamp,
      lastBurstSize: this.lastBurstSize,
      recentJobs: recent.map((j) => ({
        id: j.id,
        status: j.status,
        queuePosition: j.queuePosition,
        estimatedWaitMs: j.estimatedWaitMs,
        humorStyle: j.data.humorStyle,
        createdAt: new Date(j.timestamp).toISOString(),
        processedAt: j.processedOn ? new Date(j.processedOn).toISOString() : undefined,
        finishedAt: j.finishedOn ? new Date(j.finishedOn).toISOString() : undefined,
        durationMs: j.durationMs || undefined,
        provider: j.returnvalue?.provider,
      })),
    };
  }

  // Clear completed and failed history
  public clearHistory(): void {
    this.completedJobs.clear();
    this.failedJobs.clear();
  }

  private pruneOldJobs(): void {
    if (this.completedJobs.size > 500) {
      const keys = Array.from(this.completedJobs.keys()).slice(0, 200);
      keys.forEach((k) => this.completedJobs.delete(k));
    }
    if (this.failedJobs.size > 100) {
      const keys = Array.from(this.failedJobs.keys()).slice(0, 50);
      keys.forEach((k) => this.failedJobs.delete(k));
    }
  }
}

// Export singleton BullMQ job queue with default 5 jobs/sec strict limit
export const bullMQQueue = new BullMQJobQueue(5);
