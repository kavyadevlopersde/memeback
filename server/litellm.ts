import { GoogleGenAI, Type } from '@google/genai';
import { 
  CaptionChoice, 
  ProviderHealth, 
  LLMProviderName, 
  AccountPoolStatus, 
  PersonAccountStatus,
  SingleProviderPoolStatus,
  TenacityConfig
} from '../src/types';

// ============================================================================
// 1. 5-PERSON MULTI-PROVIDER ACCOUNT DEFINITIONS & DATA STRUCTURES
// ============================================================================

export interface ProviderKeyItem {
  customKey?: string;
  envKeyName: string;
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  consecutiveErrors: number;
  cooldownUntil: number; // timestamp in ms
  lastLatencyMs?: number;
  lastUsedAt?: string;
}

export interface InternalPersonAccount {
  id: string; // 'person-1' .. 'person-5'
  personName: string;
  emailOrNote: string;
  isActive: boolean;
  keys: {
    google: ProviderKeyItem;
    groq: ProviderKeyItem;
    openrouter: ProviderKeyItem;
    nvidia: ProviderKeyItem;
  };
}

// In-memory global custom keys override (backward compatibility & single override)
export interface ProviderKeys {
  google?: string;
  groq?: string;
  openrouter?: string;
  nvidia?: string;
  fastapi?: string;
}

export const customKeys: ProviderKeys = {};

// Initial 5 Person Accounts with 4 Provider slots each
const INITIAL_ACCOUNTS: InternalPersonAccount[] = [
  {
    id: 'person-1',
    personName: 'Person 1 (Account Alpha)',
    emailOrNote: 'Primary Account / Dev Team',
    isActive: true,
    keys: {
      google: { envKeyName: 'GEMINI_API_KEY_1', totalRequests: 0, successfulRequests: 0, failedRequests: 0, consecutiveErrors: 0, cooldownUntil: 0 },
      groq: { envKeyName: 'GROQ_API_KEY_1', totalRequests: 0, successfulRequests: 0, failedRequests: 0, consecutiveErrors: 0, cooldownUntil: 0 },
      openrouter: { envKeyName: 'OPENROUTER_API_KEY_1', totalRequests: 0, successfulRequests: 0, failedRequests: 0, consecutiveErrors: 0, cooldownUntil: 0 },
      nvidia: { envKeyName: 'NVIDIA_API_KEY_1', totalRequests: 0, successfulRequests: 0, failedRequests: 0, consecutiveErrors: 0, cooldownUntil: 0 },
    },
  },
  {
    id: 'person-2',
    personName: 'Person 2 (Account Beta)',
    emailOrNote: 'Account 2 / High Capacity',
    isActive: true,
    keys: {
      google: { envKeyName: 'GEMINI_API_KEY_2', totalRequests: 0, successfulRequests: 0, failedRequests: 0, consecutiveErrors: 0, cooldownUntil: 0 },
      groq: { envKeyName: 'GROQ_API_KEY_2', totalRequests: 0, successfulRequests: 0, failedRequests: 0, consecutiveErrors: 0, cooldownUntil: 0 },
      openrouter: { envKeyName: 'OPENROUTER_API_KEY_2', totalRequests: 0, successfulRequests: 0, failedRequests: 0, consecutiveErrors: 0, cooldownUntil: 0 },
      nvidia: { envKeyName: 'NVIDIA_API_KEY_2', totalRequests: 0, successfulRequests: 0, failedRequests: 0, consecutiveErrors: 0, cooldownUntil: 0 },
    },
  },
  {
    id: 'person-3',
    personName: 'Person 3 (Account Gamma)',
    emailOrNote: 'Account 3 / Peak RPM Burst',
    isActive: true,
    keys: {
      google: { envKeyName: 'GEMINI_API_KEY_3', totalRequests: 0, successfulRequests: 0, failedRequests: 0, consecutiveErrors: 0, cooldownUntil: 0 },
      groq: { envKeyName: 'GROQ_API_KEY_3', totalRequests: 0, successfulRequests: 0, failedRequests: 0, consecutiveErrors: 0, cooldownUntil: 0 },
      openrouter: { envKeyName: 'OPENROUTER_API_KEY_3', totalRequests: 0, successfulRequests: 0, failedRequests: 0, consecutiveErrors: 0, cooldownUntil: 0 },
      nvidia: { envKeyName: 'NVIDIA_API_KEY_3', totalRequests: 0, successfulRequests: 0, failedRequests: 0, consecutiveErrors: 0, cooldownUntil: 0 },
    },
  },
  {
    id: 'person-4',
    personName: 'Person 4 (Account Delta)',
    emailOrNote: 'Account 4 / Vision & Scorer',
    isActive: true,
    keys: {
      google: { envKeyName: 'GEMINI_API_KEY_4', totalRequests: 0, successfulRequests: 0, failedRequests: 0, consecutiveErrors: 0, cooldownUntil: 0 },
      groq: { envKeyName: 'GROQ_API_KEY_4', totalRequests: 0, successfulRequests: 0, failedRequests: 0, consecutiveErrors: 0, cooldownUntil: 0 },
      openrouter: { envKeyName: 'OPENROUTER_API_KEY_4', totalRequests: 0, successfulRequests: 0, failedRequests: 0, consecutiveErrors: 0, cooldownUntil: 0 },
      nvidia: { envKeyName: 'NVIDIA_API_KEY_4', totalRequests: 0, successfulRequests: 0, failedRequests: 0, consecutiveErrors: 0, cooldownUntil: 0 },
    },
  },
  {
    id: 'person-5',
    personName: 'Person 5 (Account Epsilon)',
    emailOrNote: 'Account 5 / Standby Failover',
    isActive: true,
    keys: {
      google: { envKeyName: 'GEMINI_API_KEY_5', totalRequests: 0, successfulRequests: 0, failedRequests: 0, consecutiveErrors: 0, cooldownUntil: 0 },
      groq: { envKeyName: 'GROQ_API_KEY_5', totalRequests: 0, successfulRequests: 0, failedRequests: 0, consecutiveErrors: 0, cooldownUntil: 0 },
      openrouter: { envKeyName: 'OPENROUTER_API_KEY_5', totalRequests: 0, successfulRequests: 0, failedRequests: 0, consecutiveErrors: 0, cooldownUntil: 0 },
      nvidia: { envKeyName: 'NVIDIA_API_KEY_5', totalRequests: 0, successfulRequests: 0, failedRequests: 0, consecutiveErrors: 0, cooldownUntil: 0 },
    },
  },
];

export const personAccountsPool: InternalPersonAccount[] = JSON.parse(JSON.stringify(INITIAL_ACCOUNTS));

// Provider-specific Round-Robin rotation indices
const roundRobinIndices: { [provider in 'google' | 'groq' | 'openrouter' | 'nvidia']: number } = {
  google: 0,
  groq: 0,
  openrouter: 0,
  nvidia: 0,
};

let totalTenacityRetriesHandled = 0;

// Client Cache for Google GenAI instances keyed by API key
const googleClientCache = new Map<string, GoogleGenAI>();

export function getOrCreateGoogleClient(apiKey: string): GoogleGenAI {
  let client = googleClientCache.get(apiKey);
  if (!client) {
    client = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-memezy-litellm' } },
    });
    googleClientCache.set(apiKey, client);
  }
  return client;
}

// Resolve effective API key for a specific person account and provider
export function getEffectiveKeyForAccountProvider(
  account: InternalPersonAccount,
  provider: 'google' | 'groq' | 'openrouter' | 'nvidia'
): string | null {
  const pKey = account.keys[provider];
  if (pKey?.customKey && pKey.customKey.trim()) {
    return pKey.customKey.trim();
  }

  const envVal = process.env[pKey?.envKeyName];
  if (envVal && envVal.trim()) {
    return envVal.trim();
  }

  // Fallback defaults for Person 1 / primary account
  if (account.id === 'person-1') {
    if (provider === 'google') {
      return customKeys.google || process.env.GEMINI_API_KEY || null;
    }
    if (provider === 'groq') {
      return customKeys.groq || process.env.GROQ_API_KEY || null;
    }
    if (provider === 'openrouter') {
      return customKeys.openrouter || process.env.OPENROUTER_API_KEY || null;
    }
    if (provider === 'nvidia') {
      return customKeys.nvidia || process.env.NVIDIA_API_KEY || null;
    }
  }

  return null;
}

// Backward compatibility alias for Google
export function getEffectiveKeyForAccount(account: InternalPersonAccount): string | null {
  return getEffectiveKeyForAccountProvider(account, 'google');
}

// Mask key for safe UI display
export function maskKey(key: string): string {
  if (!key) return '';
  if (key.length <= 8) return '****' + key.slice(-2);
  return key.slice(0, 4) + '...' + key.slice(-4);
}

// Get active eligible accounts for a specific provider
export function getActiveAccountsForProvider(
  provider: 'google' | 'groq' | 'openrouter' | 'nvidia'
): Array<{ account: InternalPersonAccount; key: string }> {
  const list: Array<{ account: InternalPersonAccount; key: string }> = [];
  for (const acc of personAccountsPool) {
    if (!acc.isActive) continue;
    const key = getEffectiveKeyForAccountProvider(acc, provider);
    if (key) {
      list.push({ account: acc, key });
    }
  }
  return list;
}

// ============================================================================
// 2. ROUND-ROBIN KEY ROTATION ACROSS ALL PROVIDERS
// ============================================================================

export function getNextRoundRobinAccountForProvider(
  provider: 'google' | 'groq' | 'openrouter' | 'nvidia',
  excludeAccountIds: Set<string> = new Set()
): {
  account: InternalPersonAccount;
  key: string;
  client?: GoogleGenAI;
  index: number;
} | null {
  const activeList = getActiveAccountsForProvider(provider);
  if (activeList.length === 0) {
    return null;
  }

  const now = Date.now();
  const total = activeList.length;
  let candidateIndex = -1;

  // 1. Try to find an account not in cooldown and not previously excluded
  for (let i = 0; i < total; i++) {
    const checkIdx = (roundRobinIndices[provider] + i) % total;
    const item = activeList[checkIdx];

    if (excludeAccountIds.has(item.account.id)) continue;

    const cooldown = item.account.keys[provider].cooldownUntil;
    if (cooldown && cooldown > now) continue;

    candidateIndex = checkIdx;
    break;
  }

  // 2. If all eligible are in cooldown, pick the one that expires soonest
  if (candidateIndex === -1) {
    let earliestExpiry = Infinity;
    for (let i = 0; i < total; i++) {
      const checkIdx = (roundRobinIndices[provider] + i) % total;
      const item = activeList[checkIdx];
      if (excludeAccountIds.has(item.account.id)) continue;
      const exp = item.account.keys[provider].cooldownUntil || 0;
      if (exp < earliestExpiry) {
        earliestExpiry = exp;
        candidateIndex = checkIdx;
      }
    }
  }

  // 3. Fallback to current pointer
  if (candidateIndex === -1) {
    candidateIndex = roundRobinIndices[provider] % total;
  }

  const selected = activeList[candidateIndex];

  // Advance pointer for next call (pure Round-Robin rotation)
  roundRobinIndices[provider] = (candidateIndex + 1) % total;

  let client: GoogleGenAI | undefined = undefined;
  if (provider === 'google') {
    client = getOrCreateGoogleClient(selected.key);
  }

  return {
    account: selected.account,
    key: selected.key,
    client,
    index: candidateIndex,
  };
}

// Backward compatibility alias for Google
export function getNextRoundRobinAccount(excludeAccountIds: Set<string> = new Set()) {
  return getNextRoundRobinAccountForProvider('google', excludeAccountIds);
}

// ============================================================================
// 3. ADVANCED TENACITY RETRY & STOP ENGINE WITH PROVIDER CIRCUIT-BREAKER
// ============================================================================

export interface TenacityOptions {
  maxAttempts?: number;
  initialDelayMs?: number;
  maxDelayMs?: number;
  backoffFactor?: number;
  jitter?: boolean;
  stopAfterDelayMs?: number;
  cooldownPeriodSec?: number;
  name?: string;
  provider?: 'google' | 'groq' | 'openrouter' | 'nvidia';
}

export const defaultTenacityConfig: TenacityConfig = {
  maxAttempts: 5, // allows rotating through all 5 persons
  initialDelayMs: 180,
  maxDelayMs: 2200,
  backoffFactor: 1.8,
  jitter: true,
  stopAfterDelayMs: 15000, // 15-second stop deadline
  cooldownPeriodSec: 30, // 30-second circuit breaker cooldown
};

export async function executeTenacityRetry<T>(
  operation: (attempt: number, rotatedAccount?: InternalPersonAccount, key?: string) => Promise<T>,
  options: TenacityOptions = {}
): Promise<T> {
  const {
    maxAttempts = defaultTenacityConfig.maxAttempts,
    initialDelayMs = defaultTenacityConfig.initialDelayMs,
    maxDelayMs = defaultTenacityConfig.maxDelayMs,
    backoffFactor = defaultTenacityConfig.backoffFactor,
    jitter = defaultTenacityConfig.jitter,
    stopAfterDelayMs = defaultTenacityConfig.stopAfterDelayMs,
    cooldownPeriodSec = defaultTenacityConfig.cooldownPeriodSec,
    name = 'LiteLLM-Operation',
    provider = 'google',
  } = options;

  const startTime = Date.now();
  let lastError: any = null;
  const attemptedAccountIds = new Set<string>();

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    // Check Stop Condition 1: Total Timeout Deadline
    const elapsed = Date.now() - startTime;
    if (elapsed >= stopAfterDelayMs && attempt > 1) {
      console.warn(`[Tenacity Stop] ${name} reached timeout deadline (${elapsed}ms >= ${stopAfterDelayMs}ms). Stopping.`);
      break;
    }

    // Select next round-robin account for this provider, excluding previously failed accounts in this chain
    const rrItem = getNextRoundRobinAccountForProvider(provider, attemptedAccountIds);
    const activeAccount = rrItem?.account;
    const key = rrItem?.key;

    if (activeAccount) {
      attemptedAccountIds.add(activeAccount.id);
      const pKey = activeAccount.keys[provider];
      pKey.totalRequests++;
    }

    const attemptStart = Date.now();

    try {
      const result = await operation(attempt, activeAccount, key);

      // On Success: Update Account and Key Metrics
      if (activeAccount) {
        const pKey = activeAccount.keys[provider];
        pKey.successfulRequests++;
        pKey.consecutiveErrors = 0;
        pKey.lastLatencyMs = Date.now() - attemptStart;
        pKey.lastUsedAt = new Date().toISOString();
      }

      return result;
    } catch (err: any) {
      lastError = err;
      totalTenacityRetriesHandled++;

      const isRateLimitOrUnavailable =
        err?.status === 429 ||
        err?.status === 503 ||
        err?.code === 503 ||
        err?.message?.includes('429') ||
        err?.message?.includes('503') ||
        err?.message?.includes('UNAVAILABLE') ||
        err?.message?.includes('high demand') ||
        err?.message?.includes('RESOURCE_EXHAUSTED') ||
        err?.message?.includes('quota') ||
        err?.message?.includes('rate');

      // On Failure: Update Failure Stats & Apply Tenacity Circuit Breaker
      if (activeAccount) {
        const pKey = activeAccount.keys[provider];
        pKey.failedRequests++;
        pKey.consecutiveErrors++;
        pKey.lastLatencyMs = Date.now() - attemptStart;
        pKey.lastUsedAt = new Date().toISOString();

        if (isRateLimitOrUnavailable) {
          pKey.cooldownUntil = Date.now() + cooldownPeriodSec * 1000;
          console.warn(
            `[Tenacity Circuit Breaker] ${activeAccount.personName} (${provider.toUpperCase()}) hit 429/Quota. Set on ${cooldownPeriodSec}s cooldown. Auto-rotating to next person...`
          );
        }
      }

      // Check Stop Condition 2: Max Attempts reached
      if (attempt >= maxAttempts) {
        console.warn(`[Tenacity Stop] ${name} (${provider}) reached max attempts (${maxAttempts}). Halting retries.`);
        break;
      }

      // Calculate Exponential Backoff with Jitter
      let delay = Math.min(maxDelayMs, initialDelayMs * Math.pow(backoffFactor, attempt - 1));
      if (jitter) {
        delay += Math.random() * (delay * 0.25);
      }

      const statusTag = isRateLimitOrUnavailable ? 'Rate Limit (429/503/Quota)' : err?.message || 'Error';
      console.warn(
        `[Tenacity Retry ${attempt}/${maxAttempts}] ${name} (${provider} - ${statusTag}). Rotating key in ${Math.round(delay)}ms...`
      );

      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw lastError;
}

// ============================================================================
// 4. ACCOUNT POOL STATUS & METRICS CALCULATION
// ============================================================================

export function getAccountPoolStatus(): AccountPoolStatus {
  const now = Date.now();

  const providers: Array<'google' | 'groq' | 'openrouter' | 'nvidia'> = ['google', 'groq', 'openrouter', 'nvidia'];
  const providerRpmRates: { [k in 'google' | 'groq' | 'openrouter' | 'nvidia']: number } = {
    google: 15,
    groq: 30,
    openrouter: 20,
    nvidia: 10,
  };

  const providerPoolSummaries: any = {};
  let totalConfiguredKeys = 0;
  let totalPoolRpmCapacity = 0;

  for (const p of providers) {
    const activeAccounts = getActiveAccountsForProvider(p);
    const activeCount = activeAccounts.length;
    const singleRpm = providerRpmRates[p];
    const capacity = activeCount * singleRpm;
    totalConfiguredKeys += activeCount;
    totalPoolRpmCapacity += capacity;

    const nextIdx = activeAccounts.length > 0 ? roundRobinIndices[p] % activeAccounts.length : 0;
    const nextPersonName = activeAccounts[nextIdx]?.account.personName || 'Person 1 (Account Alpha)';
    const totalPRequests = personAccountsPool.reduce((sum, a) => sum + a.keys[p].totalRequests, 0);

    const labels: { [k: string]: string } = {
      google: 'Google Gemini 5-Person Pool (3.7 / 3.6 Flash Series)',
      groq: 'Groq Cloud 5-Person Pool (Llama 3.3 70B Versatile)',
      openrouter: 'OpenRouter 5-Person Pool (Gemini 2.0 / Llama 3.3 Free)',
      nvidia: 'NVIDIA NIM 5-Person Pool (Llama 3.2 11B Vision)',
    };

    const models: { [k: string]: string } = {
      google: 'gemini-3.7-flash / gemini-3.1-flash-lite',
      groq: 'llama-3.3-70b-versatile',
      openrouter: 'google/gemini-2.0-flash-lite:free',
      nvidia: 'meta/llama-3.2-11b-vision-instruct',
    };

    providerPoolSummaries[p] = {
      provider: p,
      label: labels[p],
      model: models[p],
      totalKeys: 5,
      activeKeysCount: activeCount,
      currentRoundRobinIndex: nextIdx,
      currentActivePersonName: nextPersonName,
      totalRequests: totalPRequests,
      rpmCapacity: capacity,
      singleKeyRpm: singleRpm,
      multiplier: Math.max(1, activeCount),
    };
  }

  // Build per-person status
  const accountsStatus: PersonAccountStatus[] = personAccountsPool.map((acc) => {
    const geminiKey = getEffectiveKeyForAccountProvider(acc, 'google');
    const groqKey = getEffectiveKeyForAccountProvider(acc, 'groq');
    const openrouterKey = getEffectiveKeyForAccountProvider(acc, 'openrouter');
    const nvidiaKey = getEffectiveKeyForAccountProvider(acc, 'nvidia');

    const totalReq =
      acc.keys.google.totalRequests +
      acc.keys.groq.totalRequests +
      acc.keys.openrouter.totalRequests +
      acc.keys.nvidia.totalRequests;

    const totalSuccess =
      acc.keys.google.successfulRequests +
      acc.keys.groq.successfulRequests +
      acc.keys.openrouter.successfulRequests +
      acc.keys.nvidia.successfulRequests;

    const totalFailed =
      acc.keys.google.failedRequests +
      acc.keys.groq.failedRequests +
      acc.keys.openrouter.failedRequests +
      acc.keys.nvidia.failedRequests;

    const totalErrors =
      acc.keys.google.consecutiveErrors +
      acc.keys.groq.consecutiveErrors +
      acc.keys.openrouter.consecutiveErrors +
      acc.keys.nvidia.consecutiveErrors;

    const makeKeyStatus = (provider: 'google' | 'groq' | 'openrouter' | 'nvidia', key: string | null) => {
      const pKey = acc.keys[provider];
      const inCooldown = Boolean(pKey.cooldownUntil && pKey.cooldownUntil > now);
      const cooldownSecondsLeft = inCooldown ? Math.max(0, Math.ceil((pKey.cooldownUntil - now) / 1000)) : 0;
      return {
        hasKey: Boolean(key),
        maskedKey: key ? maskKey(key) : undefined,
        inCooldown,
        cooldownSecondsLeft,
        totalRequests: pKey.totalRequests,
        successfulRequests: pKey.successfulRequests,
        failedRequests: pKey.failedRequests,
        lastLatencyMs: pKey.lastLatencyMs,
        lastUsedAt: pKey.lastUsedAt,
      };
    };

    return {
      id: acc.id,
      personName: acc.personName,
      emailOrNote: acc.emailOrNote,
      isActive: acc.isActive,
      gemini: makeKeyStatus('google', geminiKey),
      groq: makeKeyStatus('groq', groqKey),
      openrouter: makeKeyStatus('openrouter', openrouterKey),
      nvidia: makeKeyStatus('nvidia', nvidiaKey),
      totalRequests: totalReq,
      successfulRequests: totalSuccess,
      failedRequests: totalFailed,
      consecutiveErrors: totalErrors,
    };
  });

  const activeAccountsCount = accountsStatus.filter(
    (a) => a.isActive && (a.gemini.hasKey || a.groq.hasKey || a.openrouter.hasKey || a.nvidia.hasKey)
  ).length;

  const totalPoolRequests = accountsStatus.reduce((sum, a) => sum + a.totalRequests, 0);

  return {
    totalAccounts: personAccountsPool.length,
    activeAccountsCount,
    totalConfiguredKeys,
    totalPoolRpmCapacity: Math.max(75, totalPoolRpmCapacity),
    currentRoundRobinIndex: roundRobinIndices.google,
    currentActiveAccountName: providerPoolSummaries.google.currentActivePersonName,
    totalPoolRequests,
    tenacityRetriesHandled: totalTenacityRetriesHandled,
    accounts: accountsStatus,
    providerPools: providerPoolSummaries,
    rotationStrategy: 'multi-provider-5-person-round-robin-tenacity',
  };
}

// Update / Save Keys for the 5-Person Multi-Provider Account Pool
export function saveAccountPoolKeys(
  updates: Array<{
    id: string;
    personName?: string;
    emailOrNote?: string;
    isActive?: boolean;
    geminiKey?: string;
    groqKey?: string;
    openrouterKey?: string;
    nvidiaKey?: string;
    apiKey?: string; // fallback alias for gemini
  }>
) {
  for (const upd of updates) {
    const acc = personAccountsPool.find((a) => a.id === upd.id);
    if (acc) {
      if (upd.personName !== undefined) acc.personName = upd.personName.trim() || acc.personName;
      if (upd.emailOrNote !== undefined) acc.emailOrNote = upd.emailOrNote.trim() || acc.emailOrNote;
      if (upd.isActive !== undefined) acc.isActive = upd.isActive;

      // Google Gemini Key
      const gKey = upd.geminiKey !== undefined ? upd.geminiKey : upd.apiKey;
      if (gKey !== undefined) {
        acc.keys.google.customKey = gKey.trim() || undefined;
      }
      // Groq Key
      if (upd.groqKey !== undefined) {
        acc.keys.groq.customKey = upd.groqKey.trim() || undefined;
      }
      // OpenRouter Key
      if (upd.openrouterKey !== undefined) {
        acc.keys.openrouter.customKey = upd.openrouterKey.trim() || undefined;
      }
      // NVIDIA Key
      if (upd.nvidiaKey !== undefined) {
        acc.keys.nvidia.customKey = upd.nvidiaKey.trim() || undefined;
      }
    }
  }

  // Clear google client cache so updated keys take effect immediately
  googleClientCache.clear();
  return getAccountPoolStatus();
}

// Reset all pool metrics
export function resetAccountPoolStats() {
  for (const acc of personAccountsPool) {
    for (const p of ['google', 'groq', 'openrouter', 'nvidia'] as const) {
      acc.keys[p].totalRequests = 0;
      acc.keys[p].successfulRequests = 0;
      acc.keys[p].failedRequests = 0;
      acc.keys[p].consecutiveErrors = 0;
      acc.keys[p].cooldownUntil = 0;
      acc.keys[p].lastLatencyMs = undefined;
    }
  }
  totalTenacityRetriesHandled = 0;
  return getAccountPoolStatus();
}

// ============================================================================
// 5. PROVIDER HEALTH & STATUS FOR LITELLM OVERVIEW
// ============================================================================

export function getProvidersStatus(): ProviderHealth[] {
  const poolStatus = getAccountPoolStatus();
  const gPool = poolStatus.providerPools.google;
  const grPool = poolStatus.providerPools.groq;
  const orPool = poolStatus.providerPools.openrouter;
  const nvPool = poolStatus.providerPools.nvidia;
  const hasFastApi = Boolean(customKeys.fastapi || process.env.FASTAPI_BACKEND_URL);

  return [
    {
      name: 'google',
      label: `Google Gemini 5-Person Pool (${gPool.activeKeysCount}/5 Active • ${gPool.rpmCapacity} RPM)`,
      model: 'gemini-3.7-flash (Gemini 3.6 Flash Series) • 5x Round Robin',
      status: gPool.activeKeysCount > 0 ? 'active' : 'standby',
      hasKey: gPool.activeKeysCount > 0,
      freeTier: true,
      priority: 1,
      latencyMs: gPool.activeKeysCount > 0 ? 195 : undefined,
    },
    {
      name: 'groq',
      label: `Groq Cloud 5-Person Pool (${grPool.activeKeysCount}/5 Active • ${grPool.rpmCapacity} RPM)`,
      model: 'llama-3.3-70b-versatile • 5x Round Robin',
      status: grPool.activeKeysCount > 0 ? 'active' : 'standby',
      hasKey: grPool.activeKeysCount > 0,
      freeTier: true,
      priority: 2,
      latencyMs: grPool.activeKeysCount > 0 ? 160 : undefined,
    },
    {
      name: 'openrouter',
      label: `OpenRouter 5-Person Pool (${orPool.activeKeysCount}/5 Active • ${orPool.rpmCapacity} RPM)`,
      model: 'google/gemini-2.0-flash-lite:free • 5x Round Robin',
      status: orPool.activeKeysCount > 0 ? 'active' : 'standby',
      hasKey: orPool.activeKeysCount > 0,
      freeTier: true,
      priority: 3,
      latencyMs: orPool.activeKeysCount > 0 ? 280 : undefined,
    },
    {
      name: 'nvidia',
      label: `NVIDIA NIM 5-Person Pool (${nvPool.activeKeysCount}/5 Active • ${nvPool.rpmCapacity} RPM)`,
      model: 'meta/llama-3.2-11b-vision-instruct • 5x Round Robin',
      status: nvPool.activeKeysCount > 0 ? 'active' : 'standby',
      hasKey: nvPool.activeKeysCount > 0,
      freeTier: true,
      priority: 4,
      latencyMs: nvPool.activeKeysCount > 0 ? 260 : undefined,
    },
    {
      name: 'fastapi',
      label: 'Custom External FastAPI Server',
      model: 'fastapi-backend',
      status: hasFastApi ? 'active' : 'standby',
      hasKey: hasFastApi,
      freeTier: true,
      priority: 5,
      latencyMs: hasFastApi ? 45 : undefined,
    },
    {
      name: 'smart-engine',
      label: 'Deterministic High-Variety Smart Heuristic Engine',
      model: 'memezy-smart-vibe-v4',
      status: 'active',
      hasKey: true,
      freeTier: true,
      priority: 6,
      latencyMs: 8,
    },
  ];
}

// Single Google Client accessor for single calls
export function getGoogleClient(): GoogleGenAI | null {
  const rr = getNextRoundRobinAccountForProvider('google');
  if (rr?.client) return rr.client;
  const key = customKeys.google || process.env.GEMINI_API_KEY;
  if (!key) return null;
  return getOrCreateGoogleClient(key);
}

// ============================================================================
// 6. PROVIDER IMPLEMENTATIONS WITH ROTATION & MULTI-MODEL FALLBACK
// ============================================================================

// 1. Google Gemini Provider Call
export async function callGoogleProvider(
  promptText: string,
  cleanBase64?: string,
  mimeType: string = 'image/jpeg',
  specificAccount?: InternalPersonAccount,
  specificKey?: string
): Promise<any[]> {
  let key = specificKey;
  if (!key && specificAccount) {
    key = getEffectiveKeyForAccountProvider(specificAccount, 'google') || undefined;
  }
  if (!key) {
    const rr = getNextRoundRobinAccountForProvider('google');
    if (!rr) throw new Error('No active Google Gemini key in 5-person pool');
    key = rr.key;
  }

  const ai = getOrCreateGoogleClient(key);
  const models = ['gemini-3.7-flash', 'gemini-flash-latest', 'gemini-3.1-flash-lite'];
  let lastErr: any = null;

  for (const modelName of models) {
    try {
      const parts: any[] = [];
      if (cleanBase64) {
        parts.push({
          inlineData: {
            data: cleanBase64,
            mimeType: mimeType.includes('png') ? 'image/png' : 'image/jpeg',
          },
        });
      }
      parts.push({ text: promptText });

      const res = await ai.models.generateContent({
        model: modelName,
        contents: { parts },
        config: {
          systemInstruction:
            'You are the internet\'s funniest meme creator with mastery over both Global internet culture and authentic Desi (Indian/Hinglish/Hindi) humor, Bollywood dialogues, and relatable daily life memes. Every punchline you write is sharp, diverse, non-repeating, and makes people laugh out loud.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            description: 'Array of 6 to 8 diverse meme caption choices',
            items: {
              type: Type.OBJECT,
              properties: {
                topText: { type: Type.STRING, description: 'Top caption line or setup' },
                bottomText: { type: Type.STRING, description: 'Bottom caption line or punchline' },
                title: { type: Type.STRING, description: 'Short catchy title/angle for this choice' },
                vibe: {
                  type: Type.STRING,
                  description: 'Humor genre (e.g. Desi Funny, Hindi, Savage Roast, Bollywood, Brainrot)',
                },
                explanation: { type: Type.STRING, description: 'Why this caption hits hard' },
                language: { type: Type.STRING, description: 'Language used: hinglish, hindi, or english' },
              },
              required: ['topText', 'bottomText', 'title', 'vibe', 'explanation'],
            },
          },
        },
      });

      const raw = res.text || '[]';
      let parsed: any[] = [];
      try {
        parsed = JSON.parse(raw);
      } catch {
        const match = raw.match(/\[[\s\S]*\]/);
        if (match) parsed = JSON.parse(match[0]);
      }
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    } catch (e: any) {
      lastErr = e;
      const is503or429 =
        e?.status === 503 ||
        e?.code === 503 ||
        e?.message?.includes('503') ||
        e?.message?.includes('UNAVAILABLE') ||
        e?.message?.includes('high demand') ||
        e?.status === 429;
      console.warn(
        `[LiteLLM Google Pool] Model ${modelName} ${is503or429 ? 'temporary 503/429' : 'error'}, trying next model:`,
        e?.message || e
      );
    }
  }

  throw lastErr || new Error('All Google Gemini models failed');
}

// 2. Groq Cloud Provider Call with Key Rotation
export async function callGroqProvider(
  promptText: string,
  cleanBase64?: string,
  mimeType: string = 'image/jpeg',
  specificAccount?: InternalPersonAccount,
  specificKey?: string
): Promise<any[]> {
  let apiKey = specificKey;
  if (!apiKey && specificAccount) {
    apiKey = getEffectiveKeyForAccountProvider(specificAccount, 'groq') || undefined;
  }
  if (!apiKey) {
    const rr = getNextRoundRobinAccountForProvider('groq');
    if (!rr) throw new Error('No Groq API key configured in 5-person pool');
    apiKey = rr.key;
  }

  const messages: any[] = [
    {
      role: 'system',
      content:
        'You are an award winning AI meme creator and culture genius. Return ONLY a valid JSON array of 6 to 8 meme objects with keys: topText, bottomText, title, vibe, explanation, language.',
    },
  ];

  if (cleanBase64) {
    messages.push({
      role: 'user',
      content: [
        { type: 'text', text: promptText },
        {
          type: 'image_url',
          image_url: { url: `data:${mimeType};base64,${cleanBase64}` },
        },
      ],
    });
  } else {
    messages.push({ role: 'user', content: promptText });
  }

  const models = ['llama-3.3-70b-versatile', 'llama-3.2-11b-vision-preview', 'llama-3.1-8b-instant'];
  let lastErr: any = null;

  for (const model of models) {
    try {
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.8,
          response_format: { type: 'json_object' },
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Groq HTTP ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content || '{}';
      const parsedObj = JSON.parse(content);
      const items = Array.isArray(parsedObj)
        ? parsedObj
        : parsedObj.captions || parsedObj.memes || parsedObj.data || Object.values(parsedObj)[0];

      if (Array.isArray(items) && items.length > 0) {
        return items;
      }
    } catch (err) {
      lastErr = err;
      console.warn(`[LiteLLM Groq Pool] Model ${model} error:`, err);
    }
  }

  throw lastErr || new Error('Groq inference failed');
}

// 3. OpenRouter Provider Call with Key Rotation
export async function callOpenRouterProvider(
  promptText: string,
  cleanBase64?: string,
  mimeType: string = 'image/jpeg',
  specificAccount?: InternalPersonAccount,
  specificKey?: string
): Promise<any[]> {
  let apiKey = specificKey;
  if (!apiKey && specificAccount) {
    apiKey = getEffectiveKeyForAccountProvider(specificAccount, 'openrouter') || undefined;
  }
  if (!apiKey) {
    const rr = getNextRoundRobinAccountForProvider('openrouter');
    if (!rr) throw new Error('No OpenRouter API key configured in 5-person pool');
    apiKey = rr.key;
  }

  const messages: any[] = [
    {
      role: 'system',
      content:
        'You are an elite internet meme creator. Return ONLY valid JSON array of 6 to 8 meme objects: [{"topText": "...", "bottomText": "...", "title": "...", "vibe": "...", "explanation": "...", "language": "..."}]',
    },
    { role: 'user', content: promptText },
  ];

  const models = [
    'google/gemini-2.0-flash-lite:free',
    'meta-llama/llama-3.3-70b-instruct:free',
    'mistralai/mistral-small-24b-instruct-2501:free',
  ];

  let lastErr: any = null;
  for (const model of models) {
    try {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
          'HTTP-Referer': 'https://ai.studio',
          'X-Title': 'Memezy AI Generator',
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.8,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`OpenRouter HTTP ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content || '[]';
      let parsed: any[] = [];
      try {
        parsed = JSON.parse(content);
      } catch {
        const match = content.match(/\[[\s\S]*\]/);
        if (match) parsed = JSON.parse(match[0]);
      }

      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    } catch (err) {
      lastErr = err;
      console.warn(`[LiteLLM OpenRouter Pool] Model ${model} error:`, err);
    }
  }

  throw lastErr || new Error('OpenRouter inference failed');
}

// 4. NVIDIA NIM Provider Call with Key Rotation
export async function callNvidiaProvider(
  promptText: string,
  cleanBase64?: string,
  mimeType: string = 'image/jpeg',
  specificAccount?: InternalPersonAccount,
  specificKey?: string
): Promise<any[]> {
  let apiKey = specificKey;
  if (!apiKey && specificAccount) {
    apiKey = getEffectiveKeyForAccountProvider(specificAccount, 'nvidia') || undefined;
  }
  if (!apiKey) {
    const rr = getNextRoundRobinAccountForProvider('nvidia');
    if (!rr) throw new Error('No NVIDIA API key configured in 5-person pool');
    apiKey = rr.key;
  }

  const messages: any[] = [
    {
      role: 'system',
      content:
        'You are an AI meme expert. Return ONLY valid JSON array of 6-8 meme objects with topText, bottomText, title, vibe, explanation, language.',
    },
    { role: 'user', content: promptText },
  ];

  const models = ['meta/llama-3.2-11b-vision-instruct', 'meta/llama-3.1-70b-instruct'];
  let lastErr: any = null;

  for (const model of models) {
    try {
      const response = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.7,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`NVIDIA HTTP ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content || '[]';
      let parsed: any[] = [];
      try {
        parsed = JSON.parse(content);
      } catch {
        const match = content.match(/\[[\s\S]*\]/);
        if (match) parsed = JSON.parse(match[0]);
      }

      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    } catch (err) {
      lastErr = err;
      console.warn(`[LiteLLM NVIDIA Pool] Model ${model} error:`, err);
    }
  }

  throw lastErr || new Error('NVIDIA NIM inference failed');
}

// ============================================================================
// 7. LITELLM MASTER ROUTER FOR CAPTIONS ACROSS ALL 5-PERSON POOLS & TENACITY
// ============================================================================

export async function routeCaptionGeneration(params: {
  promptText: string;
  cleanBase64?: string;
  mimeType?: string;
  humorStyle: string;
  languageMode: string;
  excludeCaptions?: string[];
}): Promise<{ source: string; provider: LLMProviderName; captions: CaptionChoice[]; rotatedAccount?: string }> {
  const { promptText, cleanBase64, mimeType = 'image/jpeg', humorStyle, languageMode } = params;

  const poolStatus = getAccountPoolStatus();

  // Cascade list of providers to try with their 5-person pools:
  const providersToAttempt: Array<'google' | 'groq' | 'openrouter' | 'nvidia'> = [
    'google',
    'groq',
    'openrouter',
    'nvidia',
  ];

  for (const provider of providersToAttempt) {
    const pPool = poolStatus.providerPools[provider];
    if (pPool.activeKeysCount === 0) continue;

    let usedAccountName = '';

    try {
      const results = await executeTenacityRetry(
        async (attempt, activeAccount, key) => {
          usedAccountName = activeAccount ? `${activeAccount.personName} (${provider.toUpperCase()})` : provider;

          if (provider === 'google') {
            return await callGoogleProvider(promptText, cleanBase64, mimeType, activeAccount, key);
          }
          if (provider === 'groq') {
            return await callGroqProvider(promptText, cleanBase64, mimeType, activeAccount, key);
          }
          if (provider === 'openrouter') {
            return await callOpenRouterProvider(promptText, cleanBase64, mimeType, activeAccount, key);
          }
          if (provider === 'nvidia') {
            return await callNvidiaProvider(promptText, cleanBase64, mimeType, activeAccount, key);
          }
          throw new Error(`Unsupported provider: ${provider}`);
        },
        {
          maxAttempts: Math.max(3, Math.min(5, pPool.activeKeysCount + 1)),
          initialDelayMs: 150,
          maxDelayMs: 2000,
          backoffFactor: 1.8,
          jitter: true,
          stopAfterDelayMs: 12000,
          name: `LiteLLM-${provider.toUpperCase()}-5Pool`,
          provider,
        }
      );

      if (Array.isArray(results) && results.length > 0) {
        const isDesi =
          humorStyle.includes('desi') ||
          humorStyle === 'bollywood' ||
          languageMode === 'hinglish' ||
          languageMode === 'hindi';

        const formatted: CaptionChoice[] = results.slice(0, 8).map((item, idx) => ({
          id: `${provider}-${idx + 1}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          topText: item.topText || item.top_text || item.top || '',
          bottomText: item.bottomText || item.bottom_text || item.bottom || '',
          title: item.title || `Option ${idx + 1}`,
          vibe: item.vibe || humorStyle,
          explanation: item.explanation || 'AI-generated contextual humor',
          language:
            item.language || (item.topText?.match(/[\u0900-\u097F]/) ? 'hindi' : isDesi ? 'hinglish' : 'english'),
        }));

        return {
          source: 'litellm-router',
          provider,
          captions: formatted,
          rotatedAccount: usedAccountName,
        };
      }
    } catch (err: any) {
      console.warn(
        `[LiteLLM Failover] Provider 5-Pool ${provider.toUpperCase()} exhausted or failed, cascading to next provider... Error:`,
        err?.message || err
      );
    }
  }

  // Fallback to Smart Heuristic Engine
  return {
    source: 'smart-engine',
    provider: 'smart-engine',
    captions: [],
  };
}
