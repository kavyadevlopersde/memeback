export type HumorTone = 
  | 'desi_hinglish'
  | 'desi_hindi'
  | 'bollywood'
  | 'roast'
  | 'emotional_damage'
  | 'sarcastic'
  | 'relatable'
  | 'tech'
  | 'brainrot'
  | 'absurd'
  | 'corporate'
  | 'wholesome';

export type ExpressionMood =
  | 'all'
  | 'shocked'
  | 'smug'
  | 'crying_inside'
  | 'angry'
  | 'side_eye'
  | 'confused'
  | 'scheming'
  | 'exhausted'
  | 'euphoric';

export type CaptionLanguage = 'mixed' | 'hinglish' | 'hindi' | 'english';

export type FontFamily = 
  | 'Impact' 
  | 'Anton' 
  | 'Bebas Neue' 
  | 'Montserrat' 
  | 'Comic Neue' 
  | 'Plus Jakarta Sans'
  | 'Noto Sans Devanagari'
  | 'Rozha One'
  | 'Yatra One';

export interface CaptionChoice {
  id: string;
  topText: string;
  bottomText: string;
  title: string;
  vibe: string;
  explanation: string;
  language?: 'english' | 'hinglish' | 'hindi';
  expression?: ExpressionMood | string;
  expressionEmoji?: string;
  detectedEmotion?: string;
  facialExpression?: string;
}

export interface MemeTemplate {
  id: string;
  name: string;
  url: string;
  category: string;
  description: string;
  defaultTop: string;
  defaultBottom: string;
  tags: string[];
  curatedCaptions?: Array<{
    topText: string;
    bottomText: string;
    title: string;
    vibe: string;
    explanation: string;
    language?: 'english' | 'hinglish' | 'hindi';
    expression?: ExpressionMood | string;
    expressionEmoji?: string;
  }>;
}

export interface MemeStyleConfig {
  fontFamily: FontFamily;
  fontSize: number;
  textColor: string;
  strokeColor: string;
  strokeWidth: number;
  textCase: 'uppercase' | 'capitalize' | 'original';
  textPosition: 'top-bottom' | 'top-only' | 'bottom-only' | 'modern-card';
  watermark: boolean;
  shadow: boolean;
  aspectRatio: 'original' | '1:1' | '16:9' | '4:5';
}

export interface StickerItem {
  id: string;
  emoji: string;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  scale: number; // 0.5 - 2.5
  rotation: number; // degrees
}

// Multi-Agent Scoring Breakdown & Roast
export interface MultiAgentVibeScore {
  totalScore: number; // Precise decimal e.g. 96.85 / 100
  dripScore: number; // 0.0 - 100.0 (outfit, swag, fashion coherence)
  expressionScore: number; // 0.0 - 100.0 (facial micro-expressions, aura)
  backgroundScore: number; // 0.0 - 100.0 (chaos level, lighting irony, setting)
  synergyScore: number; // 0.0 - 100.0 (how well the meme punchline fits visual)
  humorScore: number; // 0.0 - 100.0 (virality index, cringe vs based)
  badgeTitle: string; // e.g. "👑 Supreme Drip Sovereign", "💀 Accidental Renaissance", "⚡ Pure Unhinged Chaos"
  badgeEmoji: string;
  roastVerdict: string; // Sharp, hilarious AI roast verdict
  auraAnalysis: string; // Agent 1: Aura & Drip Scout commentary
  comedyAnalysis: string; // Agent 2: Roast & Comedy Critic commentary
  juryVerdict: string; // Agent 3: Grand Jury Arbitrator commentary
  percentile: string; // e.g. "Top 0.8% Globally"
  calculatedAt: string;
}

export interface UserProfile {
  id: string;
  username: string;
  name?: string;
  phoneNumber?: string;
  avatar: string; // emoji or avatar url
  bio?: string;
  totalMemes: number;
  totalPoints: number;
  bestScore: number;
  rankBadge: string;
  joinedAt: string;
}

export interface LeaderboardItem {
  id: string;
  userId: string;
  username: string;
  userAvatar: string;
  originalImage: string;
  memeImage: string; // Rendered canvas dataURL or preview
  topText: string;
  bottomText: string;
  title: string;
  vibe: string;
  score: MultiAgentVibeScore;
  upvotes: number;
  createdAt: string;
}

export interface MemeHistoryItem {
  id: string;
  imageUrl: string;
  memeImage?: string;
  topText: string;
  bottomText: string;
  title: string;
  vibe: string;
  createdAt: string;
  templateName?: string;
  styleConfig: MemeStyleConfig;
  stickers: StickerItem[];
  score?: MultiAgentVibeScore;
  savedToLeaderboard?: boolean;
}

export type LLMProviderName = 'google' | 'groq' | 'openrouter' | 'nvidia' | 'fastapi' | 'smart-engine';

export interface ProviderHealth {
  name: LLMProviderName;
  label: string;
  model: string;
  status: 'active' | 'standby' | 'rate-limited' | 'error' | 'disabled';
  latencyMs?: number;
  hasKey: boolean;
  freeTier: boolean;
  priority: number;
  error?: string;
}

export interface ProviderKeyStatus {
  hasKey: boolean;
  maskedKey?: string;
  inCooldown: boolean;
  cooldownSecondsLeft?: number;
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  lastLatencyMs?: number;
  lastUsedAt?: string;
}

export interface PersonAccountStatus {
  id: string; // 'person-1' .. 'person-5'
  personName: string; // e.g. "Person 1 (Account Alpha)"
  emailOrNote?: string;
  isActive: boolean;
  // Per-provider key statuses for this person
  gemini: ProviderKeyStatus;
  groq: ProviderKeyStatus;
  openrouter: ProviderKeyStatus;
  nvidia: ProviderKeyStatus;
  // Overall aggregated stats
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  consecutiveErrors: number;
  lastUsedAt?: string;
  lastLatencyMs?: number;
}

export interface SingleProviderPoolStatus {
  provider: LLMProviderName;
  label: string;
  model: string;
  totalKeys: number;
  activeKeysCount: number;
  currentRoundRobinIndex: number;
  currentActivePersonName: string;
  totalRequests: number;
  rpmCapacity: number;
  singleKeyRpm: number;
  multiplier: number;
}

export interface AccountPoolStatus {
  totalAccounts: number; // 5 persons
  activeAccountsCount: number;
  totalConfiguredKeys: number; // up to 20 keys across 4 providers
  totalPoolRpmCapacity: number; // sum of all active provider capacities
  currentRoundRobinIndex: number;
  currentActiveAccountName: string;
  totalPoolRequests: number;
  tenacityRetriesHandled: number;
  accounts: PersonAccountStatus[];
  providerPools: {
    google: SingleProviderPoolStatus;
    groq: SingleProviderPoolStatus;
    openrouter: SingleProviderPoolStatus;
    nvidia: SingleProviderPoolStatus;
  };
  rotationStrategy: 'multi-provider-5-person-round-robin-tenacity';
}

export interface TenacityConfig {
  maxAttempts: number;
  initialDelayMs: number;
  maxDelayMs: number;
  backoffFactor: number;
  jitter: boolean;
  stopAfterDelayMs: number;
  cooldownPeriodSec: number;
}

export interface BullJobSummary {
  id: string;
  status: 'waiting' | 'active' | 'completed' | 'failed' | 'delayed';
  queuePosition: number;
  estimatedWaitMs: number;
  humorStyle?: string;
  createdAt: string;
  processedAt?: string;
  finishedAt?: string;
  durationMs?: number;
  provider?: string;
}

export interface BullQueueTelemetry {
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
  recentJobs: BullJobSummary[];
}

export interface BackendStatus {
  source: 'gemini-ai' | 'groq' | 'openrouter' | 'nvidia' | 'fastapi' | 'local-engine' | 'litellm-router';
  fastApiUrl: string;
  fastApiConnected: boolean;
  hasGeminiKey: boolean;
  activeProvider: string;
  providers: ProviderHealth[];
  accountPool?: AccountPoolStatus;
  tenacityConfig?: TenacityConfig;
  bullQueue?: BullQueueTelemetry;
  latencyMs?: number;
  lastChecked?: string;
  error?: string;
  concurrencyLoad?: {
    simulatedUsers: number;
    activePoolRequests: number;
    cacheHitRate: number;
    throughputReqSec: number;
  };
}
