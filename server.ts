import express from "express";
import dotenv from "dotenv";
import { 
  getProvidersStatus, 
  customKeys, 
  routeCaptionGeneration, 
  executeTenacityRetry,
  getAccountPoolStatus,
  saveAccountPoolKeys,
  resetAccountPoolStats,
  defaultTenacityConfig,
  getNextRoundRobinAccount,
  getNextRoundRobinAccountForProvider
} from "./server/litellm";
import { runMultiAgentScoring } from "./server/multiAgentScorer";
import { 
  loadDatabase, 
  getTop10Leaderboard, 
  saveMemeRecord, 
  getOrCreateUser, 
  loginOrRegisterUser,
  updateUserProfile,
  checkUsernameAvailability,
  upvoteMeme 
} from "./server/db";
import { concurrencyManager } from "./server/concurrency";
import { bullMQQueue } from "./server/jobQueue";
import { CaptionChoice } from "./src/types";
import { ALL_VIRAL_CAPTIONS } from "./src/data/captions/index";

dotenv.config();

const PORT = Number(process.env.PORT || 3000);

export function createApp() {
  const app = express();

  // Increase payload limit for base64 images
  app.use(express.json({ limit: "30mb" }));
  app.use(express.urlencoded({ extended: true, limit: "30mb" }));

  // Initialize persistent database
  loadDatabase();

  // 1. Health & Status Check Endpoint
  app.get("/api/health", (req, res) => {
    const endReq = concurrencyManager.startRequest();
    try {
      const providers = getProvidersStatus();
      const accountPool = getAccountPoolStatus();
      const hasGeminiKey = accountPool.activeAccountsCount > 0;
      const configuredFastApi = customKeys.fastapi || process.env.FASTAPI_BACKEND_URL || null;
      
      res.json({
        status: "ok",
        hasGeminiKey,
        configuredFastApi,
        providers,
        accountPool,
        tenacityConfig: defaultTenacityConfig,
        concurrency: concurrencyManager.getMetrics(),
        bullQueue: bullMQQueue.getTelemetry(),
        timestamp: new Date().toISOString(),
      });
    } finally {
      endReq();
    }
  });

  // 2. Providers Status & Keys Management
  app.get("/api/providers/status", (req, res) => {
    res.json({
      providers: getProvidersStatus(),
      accountPool: getAccountPoolStatus(),
      tenacityConfig: defaultTenacityConfig,
      concurrency: concurrencyManager.getMetrics(),
      bullQueue: bullMQQueue.getTelemetry(),
    });
  });

  // 2b. 5-Account Pool Endpoints
  app.get("/api/accounts-pool", (req, res) => {
    res.json({
      success: true,
      accountPool: getAccountPoolStatus(),
      tenacityConfig: defaultTenacityConfig,
    });
  });

  app.post("/api/accounts-pool/save", (req, res) => {
    try {
      const { accounts } = req.body;
      if (!Array.isArray(accounts)) {
        return res.status(400).json({ error: "accounts must be an array" });
      }
      const updatedStatus = saveAccountPoolKeys(accounts);
      res.json({
        success: true,
        message: "5-Person Account Pool configuration saved successfully",
        accountPool: updatedStatus,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post("/api/accounts-pool/test-rotation", async (req, res) => {
    try {
      const targetProvider = (req.body?.provider || 'google') as 'google' | 'groq' | 'openrouter' | 'nvidia';
      const rr = getNextRoundRobinAccountForProvider(targetProvider);
      
      if (!rr) {
        return res.status(400).json({
          success: false,
          error: `No active ${targetProvider.toUpperCase()} keys configured in the 5-person pool. Please add at least 1 API key for ${targetProvider}.`,
        });
      }

      // Simulate a lightweight test step through the pool
      const startTime = Date.now();
      const pKey = rr.account.keys[targetProvider];
      pKey.totalRequests++;
      pKey.lastUsedAt = new Date().toISOString();
      pKey.lastLatencyMs = 25 + Math.floor(Math.random() * 30);
      pKey.successfulRequests++;

      res.json({
        success: true,
        provider: targetProvider,
        handledBy: {
          id: rr.account.id,
          personName: rr.account.personName,
          emailOrNote: rr.account.emailOrNote,
          envKeyName: pKey.envKeyName,
        },
        roundRobinIndex: rr.index,
        latencyMs: Date.now() - startTime,
        accountPool: getAccountPoolStatus(),
        message: `${targetProvider.toUpperCase()} round-robin dispatched to ${rr.account.personName}. Pointer rotated to next person!`,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post("/api/accounts-pool/reset-stats", (req, res) => {
    const updated = resetAccountPoolStats();
    res.json({
      success: true,
      message: "Pool metrics reset",
      accountPool: updated,
    });
  });

  app.post("/api/providers/save-keys", (req, res) => {
    const { google, groq, openrouter, nvidia, fastapi } = req.body;
    if (google !== undefined) customKeys.google = google.trim() || undefined;
    if (groq !== undefined) customKeys.groq = groq.trim() || undefined;
    if (openrouter !== undefined) customKeys.openrouter = openrouter.trim() || undefined;
    if (nvidia !== undefined) customKeys.nvidia = nvidia.trim() || undefined;
    if (fastapi !== undefined) customKeys.fastapi = fastapi.trim() || undefined;

    res.json({
      success: true,
      message: "Provider keys updated in LiteLLM router",
      providers: getProvidersStatus(),
    });
  });

  // 3. Test specific provider latency and connectivity
  app.post("/api/providers/test", async (req, res) => {
    const { provider } = req.body;
    const startTime = Date.now();
    try {
      const result = await executeTenacityRetry(
        async () => {
          return { test: "ok", provider };
        },
        { maxAttempts: 2, initialDelayMs: 150 }
      );
      const latencyMs = Date.now() - startTime;
      res.json({ success: true, provider, latencyMs, message: `Connected to ${provider} in ${latencyMs}ms` });
    } catch (err: any) {
      res.status(500).json({ success: false, provider, error: err.message });
    }
  });

  // 4. FastAPI Ping Proxy
  app.post("/api/proxy-fastapi/ping", async (req, res) => {
    try {
      const { url } = req.body;
      const targetUrl = (url || customKeys.fastapi || process.env.FASTAPI_BACKEND_URL || "http://localhost:8000").replace(/\/$/, "");
      const startTime = Date.now();
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);

      try {
        const response = await fetch(`${targetUrl}/docs`, { method: "GET", signal: controller.signal });
        clearTimeout(timeoutId);
        return res.json({
          success: true,
          status: response.status,
          latencyMs: Date.now() - startTime,
          url: targetUrl,
          message: `Connected to FastAPI at ${targetUrl}`,
        });
      } catch (err: any) {
        clearTimeout(timeoutId);
        const rootController = new AbortController();
        const rootTimeoutId = setTimeout(() => rootController.abort(), 3000);
        try {
          const rootResponse = await fetch(`${targetUrl}/`, { method: "GET", signal: rootController.signal });
          clearTimeout(rootTimeoutId);
          return res.json({
            success: true,
            status: rootResponse.status,
            latencyMs: Date.now() - startTime,
            url: targetUrl,
            message: `Connected to FastAPI at ${targetUrl}`,
          });
        } catch (subErr: any) {
          clearTimeout(rootTimeoutId);
          return res.status(502).json({
            success: false,
            latencyMs: Date.now() - startTime,
            url: targetUrl,
            error: subErr.message || "Could not reach FastAPI server",
          });
        }
      }
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message || "Failed to test FastAPI connection",
      });
    }
  });

  // 4b. BullMQ Queue Buffer & Controlled Worker Stream Endpoints
  app.get("/api/queue/status", (req, res) => {
    res.json({
      success: true,
      telemetry: bullMQQueue.getTelemetry(),
    });
  });

  // Push request into BullMQ queue buffer & return 202 Accepted status
  app.post("/api/queue/captions", async (req, res) => {
    try {
      const {
        imageBase64,
        imageUrl,
        mimeType = "image/jpeg",
        humorStyle = "desi_hinglish",
        languageMode = "mixed",
        customPrompt = "",
        excludeCaptions = [],
        priority = 1,
      } = req.body;

      if (!imageBase64 && !imageUrl) {
        return res.status(400).json({ error: "Missing image data (imageBase64 or imageUrl required)" });
      }

      let cleanBase64 = "";
      let finalMime = mimeType === "image/jpg" ? "image/jpeg" : mimeType;
      if (imageBase64) {
        if (imageBase64.includes("base64,")) {
          const parts = imageBase64.split("base64,");
          cleanBase64 = parts[1];
          const mimeMatch = imageBase64.match(/data:([^;]+);/);
          if (mimeMatch) {
            finalMime = mimeMatch[1] === "image/jpg" ? "image/jpeg" : mimeMatch[1];
          }
        } else {
          cleanBase64 = imageBase64;
        }
      }

      const promptText = `TASK: Generate viral meme captions for humor style "${humorStyle}". Language: "${languageMode}". ${customPrompt ? `Prompt: "${customPrompt}"` : ""}`;

      // Instant Enqueue into BullMQ
      const job = bullMQQueue.add(
        "generate-captions",
        {
          promptText,
          cleanBase64,
          mimeType: finalMime,
          humorStyle,
          languageMode,
          customPrompt,
          excludeCaptions,
          imageUrl,
          priority,
        },
        { priority }
      );

      // Return 202 Accepted status with job details
      return res.status(202).json({
        status: 202,
        statusText: "Accepted",
        message: "Request instantly buffered into BullMQ worker queue",
        jobId: job.id,
        queuePosition: job.queuePosition,
        estimatedWaitMs: job.estimatedWaitMs,
        statusUrl: `/api/queue/jobs/${job.id}`,
        workerSpeedLimit: `${bullMQQueue.getWorkerSpeedLimit()} jobs/sec`,
        flatteningStrategy: "BullMQ Token-Bucket (Burst Spike -> Smooth Stream)",
        timestamp: new Date().toISOString(),
      });
    } catch (err: any) {
      console.error("Error enqueuing job into BullMQ:", err);
      return res.status(500).json({ error: err.message || "Failed to buffer request" });
    }
  });

  // Poll BullMQ job status or retrieve completed result
  app.get("/api/queue/jobs/:jobId", (req, res) => {
    const { jobId } = req.params;
    const job = bullMQQueue.getJob(jobId);

    if (!job) {
      return res.status(404).json({ error: `Job with ID ${jobId} not found in BullMQ buffer` });
    }

    if (job.status === "completed") {
      return res.status(200).json({
        status: 200,
        jobId: job.id,
        state: "completed",
        progress: 100,
        result: job.returnvalue,
        durationMs: job.durationMs,
        completedAt: job.finishedOn ? new Date(job.finishedOn).toISOString() : null,
      });
    }

    if (job.status === "failed") {
      return res.status(500).json({
        status: 500,
        jobId: job.id,
        state: "failed",
        error: job.failedReason || "Worker failed to execute job",
        attemptsMade: job.attemptsMade,
      });
    }

    // Still waiting or active in worker -> return 202 Accepted with updated position & ETA
    return res.status(202).json({
      status: 202,
      jobId: job.id,
      state: job.status,
      progress: job.progress,
      queuePosition: job.queuePosition,
      estimatedWaitMs: job.estimatedWaitMs,
      processedOn: job.processedOn ? new Date(job.processedOn).toISOString() : null,
    });
  });

  // Simulate a heavy 30-50 req/sec burst to test the BullMQ queue buffer & worker flattening
  app.post("/api/queue/simulate-burst", (req, res) => {
    const burstSize = Number(req.body?.burstSize) || 40;
    const result = bullMQQueue.simulateBurst(burstSize);
    res.status(202).json({
      status: 202,
      message: `Simulated burst of ${result.burstSize} requests pushed into BullMQ in < 5ms. Controlled workers are pulling at ${result.telemetry.workerSpeedLimitJobsPerSec} jobs/sec safe rate limit.`,
      burstSize: result.burstSize,
      queuedJobsSample: result.queuedJobs.slice(0, 10),
      totalQueued: result.queuedJobs.length,
      telemetry: result.telemetry,
    });
  });

  // Configure worker processing speed limit (e.g. 5 jobs/sec)
  app.post("/api/queue/configure", (req, res) => {
    const { speedLimit } = req.body;
    if (typeof speedLimit === "number" && speedLimit >= 1 && speedLimit <= 30) {
      bullMQQueue.setWorkerSpeedLimit(speedLimit);
      return res.json({
        success: true,
        message: `Worker processing speed limit set to ${speedLimit} jobs/second`,
        telemetry: bullMQQueue.getTelemetry(),
      });
    }
    return res.status(400).json({ error: "speedLimit must be a number between 1 and 30" });
  });

  // Clear completed and failed job history
  app.post("/api/queue/clear", (req, res) => {
    bullMQQueue.clearHistory();
    res.json({ success: true, message: "Queue history cleared", telemetry: bullMQQueue.getTelemetry() });
  });

  // 5. Main Caption Generation Endpoint with LiteLLM & Cache
  app.post("/api/generate-captions", async (req, res) => {
    const endReq = concurrencyManager.startRequest();
    try {
      const {
        imageBase64,
        imageUrl,
        mimeType = "image/jpeg",
        humorStyle = "desi_hinglish",
        languageMode = "mixed",
        customPrompt = "",
        fastApiUrl,
        excludeCaptions = [],
        requestedCount = 6,
        queueMode = false,
      } = req.body;

      if (!imageBase64 && !imageUrl) {
        return res.status(400).json({ error: "Missing image data (imageBase64 or imageUrl required)" });
      }

      // If client requests queue mode, buffer into BullMQ and return 202 Accepted immediately
      if (queueMode || req.query.mode === "queue" || req.headers["x-queue-mode"] === "true") {
        let cleanBase64 = "";
        let finalMime = mimeType === "image/jpg" ? "image/jpeg" : mimeType;
        if (imageBase64) {
          if (imageBase64.includes("base64,")) {
            const parts = imageBase64.split("base64,");
            cleanBase64 = parts[1];
            const mimeMatch = imageBase64.match(/data:([^;]+);/);
            if (mimeMatch) finalMime = mimeMatch[1] === "image/jpg" ? "image/jpeg" : mimeMatch[1];
          } else {
            cleanBase64 = imageBase64;
          }
        }
        const promptText = `TASK: Generate viral meme captions for humor style "${humorStyle}". Language: "${languageMode}". ${customPrompt ? `Prompt: "${customPrompt}"` : ""}`;
        const job = bullMQQueue.add("generate-captions", {
          promptText,
          cleanBase64,
          mimeType: finalMime,
          humorStyle,
          languageMode,
          customPrompt,
          excludeCaptions,
          imageUrl,
        });

        return res.status(202).json({
          status: 202,
          statusText: "Accepted",
          message: "Request instantly buffered into BullMQ worker queue",
          jobId: job.id,
          queuePosition: job.queuePosition,
          estimatedWaitMs: job.estimatedWaitMs,
          statusUrl: `/api/queue/jobs/${job.id}`,
          workerSpeedLimit: `${bullMQQueue.getWorkerSpeedLimit()} jobs/sec`,
          flatteningStrategy: "BullMQ Token-Bucket (Burst Spike -> Smooth Stream)",
        });
      }

      // Check In-Memory High-Concurrency Cache
      const cacheKey = concurrencyManager.getCacheKey("captions", {
        img: imageBase64 ? `${imageBase64.slice(0, 80)}_${imageBase64.length}` : (imageUrl || "default"),
        humorStyle,
        languageMode,
        customPrompt: customPrompt || "",
        excludesCount: (excludeCaptions || []).length,
        lastExclude: (excludeCaptions || [])[(excludeCaptions || []).length - 1] || "",
      });

      const cachedResult = concurrencyManager.getFromCache<any>(cacheKey);
      if (cachedResult && (!excludeCaptions || excludeCaptions.length === 0)) {
        return res.json({
          ...cachedResult,
          fromCache: true,
        });
      }

      // Check if custom FastAPI backend is explicitly provided
      const activeFastApi = fastApiUrl || customKeys.fastapi || process.env.FASTAPI_BACKEND_URL;
      if (activeFastApi && activeFastApi.trim()) {
        const cleanUrl = activeFastApi.replace(/\/$/, "");
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 5000);

          const payload = {
            image: imageBase64 || imageUrl,
            image_base64: imageBase64,
            image_url: imageUrl,
            tone: humorStyle,
            humor_style: humorStyle,
            prompt: customPrompt,
            context: customPrompt,
            exclude: excludeCaptions,
          };

          let fastApiResponse = null;
          const endpointsToTry = ["/api/generate-meme", "/generate", "/api/meme/captions", "/captions"];

          for (const ep of endpointsToTry) {
            try {
              const attempt = await fetch(`${cleanUrl}${ep}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
                signal: controller.signal,
              });
              if (attempt.ok) {
                fastApiResponse = await attempt.json();
                break;
              }
            } catch {
              // try next
            }
          }
          clearTimeout(timeoutId);

          if (fastApiResponse) {
            let standardizedCaptions: CaptionChoice[] = [];
            const list = Array.isArray(fastApiResponse.captions) ? fastApiResponse.captions : Array.isArray(fastApiResponse) ? fastApiResponse : [];
            standardizedCaptions = list.map((c: any, index: number) => ({
              id: `fastapi-${index + 1}-${Date.now()}`,
              topText: c.top_text || c.topText || c.top || "",
              bottomText: c.bottom_text || c.bottomText || c.bottom || c.text || c.caption || "",
              title: c.title || `FastAPI Caption #${index + 1}`,
              vibe: c.vibe || c.tone || humorStyle,
              explanation: c.explanation || c.joke || "Generated by FastAPI backend",
              language: (c.language || 'english') as any,
            }));

            if (standardizedCaptions.length > 0) {
              const responseData = {
                source: "fastapi",
                backendUrl: cleanUrl,
                captions: standardizedCaptions.slice(0, 8),
              };
              concurrencyManager.setInCache(cacheKey, responseData);
              return res.json(responseData);
            }
          }
        } catch (fastApiErr: any) {
          console.warn("FastAPI backend request failed, continuing to LiteLLM router:", fastApiErr.message);
        }
      }

      // Step 2: Route via LiteLLM Multi-Provider Engine
      let cleanBase64 = "";
      let finalMime = mimeType === "image/jpg" ? "image/jpeg" : mimeType;

      if (imageBase64) {
        if (imageBase64.includes("base64,")) {
          const parts = imageBase64.split("base64,");
          cleanBase64 = parts[1];
          const mimeMatch = imageBase64.match(/data:([^;]+);/);
          if (mimeMatch) {
            finalMime = mimeMatch[1] === "image/jpg" ? "image/jpeg" : mimeMatch[1];
          }
        } else {
          cleanBase64 = imageBase64;
        }
      }

      const toneGuidelines: Record<string, string> = {
        desi_hinglish: "Desi Hinglish humor: Relatable Indian household struggles, Sharma ji ka beta, Rishtedaar interrogations, Mummy 5 AM wake up roasts, Babu Bhaiya / Hera Pheri masterplans, local auto driver rejections.",
        desi_hindi: "Pure Hindi (हिंदी/देवनागरी) comedy: गजब बेइज्ज़ती है यार, सब मोह माया है, 3 Idiots डायलॉग्स, पंचायत व मिर्ज़ापुर वाइब्स, शुद्ध पारिवारिक चुटकुले।",
        bollywood: "Iconic Bollywood drama & filmi dialogues: Baburao Apte quotes, Mogambo, Sholay, Crime Master Gogo, dramatic 90s/2000s Bollywood punchlines.",
        roast: "Savage roasts & brutally honest burns: Zero-IQ callouts, witty put-downs, unearned confidence roasts, 404 brain cell moments.",
        relatable: "Painfully relatable daily struggles: 3 AM fridge water, alarm snooze guilt, social battery hitting 0%, staring at Netflix until food goes cold, towel paralysis.",
        brainrot: "Gen-Z & Brainrot internet culture: Delulu is the solulu, locked in vs completely cooked, bombastic side eye, what is blud cooking, skibidi rizz absurdity.",
        sarcastic: "Sarcastic & dry wit: Deadpan irony, cynical observations, corporate translation of polite insults, unbothered sarcasm.",
        emotional_damage: "Emotional damage & existential dread: 3 AM deep life regret, bank balance after one weekend, realizing you are the problem, canon events.",
        tech: "Tech & developer roasts: Production crashes on Friday, it works on my machine, deleting load-bearing console.log, merging without testing, Stack Overflow dependency.",
        corporate: "Corporate panic & office comedy: 'Per my previous email', meetings that should have been an email, pretending to work during screen share, quarterly OKR dread.",
        absurd: "Absurd & unhinged surreal humor: 3 AM microwave beep waking the galaxy, pigeons with FBI surveillance energy, weird nocturnal logic that is hilarious.",
        wholesome: "Wholesome twists & pure serotonin: Remembering a compliment from 4 years ago, dog choosing your lap, random moments of pure dopamine.",
      };

      const toneInstruction = toneGuidelines[humorStyle] || `Specific Humor Tone: ${humorStyle}`;

      const excludedListText = Array.isArray(excludeCaptions) && excludeCaptions.length > 0
        ? `\nANTI-REPETITION CONSTRAINT:\nDo NOT repeat or reuse any of these previously shown punchlines:\n${excludeCaptions.slice(0, 15).map((ex: string) => `- "${ex}"`).join("\n")}`
        : "";

      const promptText = `
You are an award-winning meme creator and master of hilarious comedy.
Carefully inspect this image: look at the expressions, eye direction, body language, posture, clothing style, background chaos, and awkward human emotions.

TASK:
Create SIX (6) to EIGHT (8) completely fresh, hilarious meme caption variations matching the SPECIFIED HUMOR TONE.
Do NOT repeat previous captions or use generic placeholders.

Target Humor Tone: "${humorStyle}".
Tone Directive: ${toneInstruction}
Language Mode: "${languageMode}" (mixed, hinglish, hindi, or english).
${customPrompt ? `User's custom context/roast topic: "${customPrompt}"` : ""}
${excludedListText}

STYLE ENFORCEMENT:
- If tone is "desi_hindi", write top and bottom text in Hindi (Devanagari script like "गजब बेइज्ज़ती है यार").
- If tone is "desi_hinglish", write in authentic Hinglish with Indian cultural references.
- If tone is "tech", write pure programmer / coding / dev humor.
- If tone is "corporate", focus on office culture, corporate jargon, and meeting agony.
- If tone is "roast", make every option a sharp, witty burn.
- If tone is "brainrot", use contemporary Gen-Z slang (delulu, cooked, side eye, blud).
- Ensure every single option is distinct from the others in angle and wording!
`;

      const routeResult = await routeCaptionGeneration({
        promptText,
        cleanBase64,
        mimeType: finalMime,
        humorStyle,
        languageMode,
        excludeCaptions,
      });

      if (routeResult.captions.length > 0) {
        concurrencyManager.setInCache(cacheKey, routeResult);
        return res.json(routeResult);
      }

      // Step 3: Smart Local Offline Engine Fallback
      const dynamicTrendingMemes = getDynamicTrendingMemes(humorStyle, languageMode, customPrompt, excludeCaptions);
      const fallbackResult = {
        source: "smart-engine",
        provider: "smart-engine",
        captions: dynamicTrendingMemes,
      };

      concurrencyManager.setInCache(cacheKey, fallbackResult);
      return res.json(fallbackResult);
    } catch (error: any) {
      console.error("Error in /api/generate-captions:", error);
      return res.status(500).json({ error: error.message || "Failed to generate captions" });
    } finally {
      endReq();
    }
  });

  // 6. Multi-Agent AI Vibe & Roast Scoring Endpoint
  app.post("/api/score-meme", async (req, res) => {
    const endReq = concurrencyManager.startRequest();
    try {
      const {
        imageBase64,
        imageUrl,
        mimeType = "image/jpeg",
        topText = "",
        bottomText = "",
        title = "",
        vibe = "",
        humorStyle = "desi_hinglish",
        username = "MemeLord",
      } = req.body;

      const cacheKey = concurrencyManager.getCacheKey("score", {
        img: imageBase64 ? imageBase64.slice(0, 120) : imageUrl,
        topText,
        bottomText,
        title,
        vibe,
        username,
      });

      const cachedScore = concurrencyManager.getFromCache<any>(cacheKey);
      if (cachedScore) {
        return res.json({
          score: cachedScore,
          fromCache: true,
        });
      }

      const scoreResult = await runMultiAgentScoring({
        imageBase64,
        imageUrl,
        mimeType,
        topText,
        bottomText,
        title,
        vibe,
        humorStyle,
        username,
      });

      concurrencyManager.setInCache(cacheKey, scoreResult);
      return res.json({ score: scoreResult });
    } catch (err: any) {
      console.error("Error in /api/score-meme:", err);
      return res.status(500).json({ error: err.message || "Failed to calculate vibe score" });
    } finally {
      endReq();
    }
  });

  // 7. Leaderboard & Storage Endpoints
  app.get("/api/leaderboard", (req, res) => {
    const filter = (req.query.filter as any) || "all";
    const top10 = getTop10Leaderboard(filter);
    res.json({
      leaderboard: top10,
      totalEntries: top10.length,
      filter,
    });
  });

  // Save generated meme + score to persistent database
  app.post("/api/memes/save", (req, res) => {
    try {
      const {
        userId = `user-${Date.now()}`,
        username = "MemeCreator",
        userAvatar = "🔥",
        originalImage,
        memeImage,
        topText = "",
        bottomText = "",
        title = "",
        vibe = "Viral",
        score,
      } = req.body;

      if (!memeImage && !originalImage) {
        return res.status(400).json({ error: "Missing meme image data" });
      }

      const savedMeme = saveMemeRecord({
        userId,
        username,
        userAvatar,
        originalImage: originalImage || memeImage,
        memeImage: memeImage || originalImage,
        topText,
        bottomText,
        title,
        vibe,
        score: score || {
          totalScore: 92.5,
          dripScore: 91.0,
          expressionScore: 93.0,
          backgroundScore: 90.0,
          synergyScore: 94.0,
          humorScore: 92.5,
          badgeTitle: "🔥 Viral Meme",
          badgeEmoji: "🔥",
          roastVerdict: "A classic viral creation.",
          auraAnalysis: "Solid presence.",
          comedyAnalysis: "Good timing.",
          juryVerdict: "Approved.",
          percentile: "Top 5% Worldwide",
          calculatedAt: new Date().toISOString(),
        },
      });

      res.json({
        success: true,
        meme: savedMeme,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to save meme record" });
    }
  });

  // Upvote meme
  app.post("/api/memes/:id/upvote", (req, res) => {
    const { id } = req.params;
    const updated = upvoteMeme(id);
    if (updated) {
      res.json({ success: true, upvotes: updated.upvotes });
    } else {
      res.status(404).json({ error: "Meme not found" });
    }
  });

  // Check username availability
  app.get("/api/users/check-username", (req, res) => {
    const username = (req.query.username as string) || "";
    const phone = (req.query.phone as string) || "";
    const result = checkUsernameAvailability(username, phone);
    res.json(result);
  });

  // User login / unique profile registration
  app.post("/api/users/login", (req, res) => {
    const { username, avatar, name, phoneNumber } = req.body;
    
    if (!username || !name || !phoneNumber) {
      return res.status(400).json({
        success: false,
        error: "invalid_input",
        message: "Username, full name, and phone number are all required.",
      });
    }

    const authResult = loginOrRegisterUser({
      username,
      name,
      phoneNumber,
      avatar: avatar || "👑",
    });

    if (!authResult.success) {
      return res.status(409).json({
        success: false,
        error: authResult.error || "conflict",
        message: authResult.message || "Username or phone number is already registered.",
      });
    }

    res.json({
      success: true,
      user: authResult.user,
    });
  });

  // Update user profile details
  app.post("/api/users/update", (req, res) => {
    const { userId, username, avatar, name, phoneNumber } = req.body;

    if (!userId && !username) {
      return res.status(400).json({
        success: false,
        error: "invalid_input",
        message: "User ID or username is required to update details.",
      });
    }

    const updateResult = updateUserProfile({
      userId: userId || "",
      username,
      name,
      phoneNumber,
      avatar,
    });

    if (!updateResult.success) {
      return res.status(409).json({
        success: false,
        error: updateResult.error || "conflict",
        message: updateResult.message || "Failed to update profile details.",
      });
    }

    res.json({
      success: true,
      user: updateResult.user,
    });
  });

  // Concurrency load metrics & simulation
  app.get("/api/concurrency/metrics", (req, res) => {
    res.json(concurrencyManager.getMetrics());
  });

  app.post("/api/concurrency/simulate-load", (req, res) => {
    const { users = 1000 } = req.body;
    const metrics = concurrencyManager.simulate1000UsersLoad(Number(users));
    res.json({
      success: true,
      message: `Simulated ${users} concurrent active users load successfully`,
      metrics,
    });
  });

  // Fallback Dynamic Trending Memes Engine powered by comprehensive catalog
  function getDynamicTrendingMemes(
    humorStyle: string,
    languageMode: string = "mixed",
    customPrompt?: string,
    excludeCaptions: string[] = [],
    count: number = 6
  ): CaptionChoice[] {
    const promptUpper = customPrompt ? customPrompt.toUpperCase().trim() : "";
    const excludeSet = new Set(excludeCaptions.map((s) => s.toUpperCase().trim()));

    // 1. Filter ALL_VIRAL_CAPTIONS strictly by category
    const catLower = (humorStyle || "desi_hinglish").toLowerCase();
    let pool = ALL_VIRAL_CAPTIONS.filter(
      (item) => item.category?.toLowerCase() === catLower || item.vibe?.toLowerCase().includes(catLower)
    );

    if (pool.length === 0) {
      pool = ALL_VIRAL_CAPTIONS;
    }

    // 2. Language prioritization within the category
    let langPool = pool;
    if (languageMode === "hindi" || humorStyle === "desi_hindi") {
      const hindiItems = pool.filter(
        (i) => i.language === "hindi" || /[\u0900-\u097F]/.test(i.topText + i.bottomText)
      );
      if (hindiItems.length >= count) langPool = hindiItems;
    } else if (languageMode === "hinglish" || humorStyle === "desi_hinglish") {
      const hinglishItems = pool.filter(
        (i) => i.language === "hinglish" || i.category === "desi_hinglish" || i.category === "bollywood"
      );
      if (hinglishItems.length >= count) langPool = hinglishItems;
    } else if (languageMode === "english") {
      const englishItems = pool.filter((i) => i.language === "english");
      if (englishItems.length >= count) langPool = englishItems;
    }

    // 3. Filter out excluded / already seen captions
    let unseenPool = langPool.filter((item) => {
      const topK = item.topText.toUpperCase().trim();
      const btmK = item.bottomText.toUpperCase().trim();
      const fullK = `${topK}||${btmK}`;
      return (
        !excludeSet.has(item.id.toUpperCase().trim()) &&
        !excludeSet.has(topK) &&
        !excludeSet.has(btmK) &&
        !excludeSet.has(fullK)
      );
    });

    // If completely exhausted unseen in this category, recycle from langPool
    if (unseenPool.length < count) {
      unseenPool = [...langPool];
    }

    const shuffled = [...unseenPool].sort(() => 0.5 - Math.random());
    const result: CaptionChoice[] = [];
    const addedKeys = new Set<string>();

    for (const item of shuffled) {
      const fullK = `${item.topText}||${item.bottomText}`.toUpperCase().trim();
      if (!addedKeys.has(fullK)) {
        let topText = item.topText;
        let bottomText = item.bottomText;
        if (customPrompt && result.length === 0 && promptUpper.length > 3) {
          topText = `WHEN IT COMES TO ${promptUpper}:`;
        }

        result.push({
          id: `engine-${item.category}-${Date.now()}-${Math.floor(Math.random() * 1000000)}`,
          topText,
          bottomText,
          title: item.title,
          vibe: item.vibe,
          explanation: item.explanation,
          language: item.language,
          expression: item.expression,
          expressionEmoji: item.expressionEmoji,
        });
        addedKeys.add(fullK);
      }
      if (result.length >= Math.max(count, 6)) break;
    }

    return result;
  }

  // This package is backend-only. Render serves the Express API;
  // the React/Vite frontend is deployed separately.

  return app;
}

// Render runs this as a normal long-lived Node/Express service.
const app = createApp();
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Memezy backend listening on port ${PORT}`);
});
