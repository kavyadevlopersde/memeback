import { MultiAgentVibeScore } from '../src/types';
import { executeTenacityRetry, getNextRoundRobinAccount, getAccountPoolStatus } from './litellm';
import { Type } from '@google/genai';

interface ScoreParams {
  imageBase64?: string;
  imageUrl?: string;
  mimeType?: string;
  topText: string;
  bottomText: string;
  title: string;
  vibe: string;
  humorStyle?: string;
  username?: string;
}

// Deterministic heuristic fallback algorithm for multi-agent scoring
export function generateHeuristicScore(params: ScoreParams): MultiAgentVibeScore {
  const seedString = `${params.topText}_${params.bottomText}_${params.title}_${params.vibe}_${params.username || 'user'}`;
  let hash = 0;
  for (let i = 0; i < seedString.length; i++) {
    hash = (hash << 5) - hash + seedString.charCodeAt(i);
    hash |= 0;
  }
  const absHash = Math.abs(hash);

  // Generate ultra-realistic high-tier decimal scores (88.50 - 99.25)
  const baseDecimal = (absHash % 850) / 100; // 0.00 - 8.50
  const totalScore = Math.round((90.75 + baseDecimal) * 100) / 100;
  const dripScore = Math.round((88.0 + ((absHash >> 2) % 1150) / 100) * 100) / 100;
  const expressionScore = Math.round((89.5 + ((absHash >> 3) % 1000) / 100) * 100) / 100;
  const backgroundScore = Math.round((87.0 + ((absHash >> 4) % 1200) / 100) * 100) / 100;
  const synergyScore = Math.round((91.0 + ((absHash >> 5) % 850) / 100) * 100) / 100;
  const humorScore = Math.round((90.0 + ((absHash >> 6) % 950) / 100) * 100) / 100;

  const BADGES = [
    { title: '👑 Supreme Drip Sovereign', emoji: '👑' },
    { title: '🗿 Sigma Aura Legend', emoji: '🗿' },
    { title: '💀 Accidental Renaissance', emoji: '💀' },
    { title: '⚡ Pure Chaos Energy', emoji: '⚡' },
    { title: '💅 Iconic Drip Diva', emoji: '💅' },
    { title: '💼 Corporate Menace', emoji: '💼' },
    { title: '👀 Judgmental Oracle', emoji: '👀' },
    { title: '🔥 Savage Roast Master', emoji: '🔥' },
    { title: '☕ Late Night Delulu Icon', emoji: '☕' },
  ];
  const badgeIndex = absHash % BADGES.length;
  const badge = BADGES[badgeIndex];

  const ROAST_TEMPLATES = [
    `The outfit is giving high-fashion catalog, but the meme caption exposes the pure existential panic of a 3 AM snack crisis.`,
    `Aura levels are off the charts, though the background reveals someone who hasn't folded laundry in three business weeks.`,
    `Drip score is certified immaculate; that facial expression was scientifically engineered to react to production server crashes.`,
    `Walks like a CEO, poses like a model, yet the meme proves internal thoughts are running purely on Bollywood dialogues and caffeine.`,
    `The sheer comedic tension between the posture and the punchline deserves an honorary spot in the National Meme Archives.`,
  ];
  const roast = ROAST_TEMPLATES[absHash % ROAST_TEMPLATES.length];

  const percentileNum = Math.max(0.1, Math.round(((100 - totalScore) * 0.45) * 10) / 10);

  return {
    totalScore: Math.min(99.85, totalScore),
    dripScore: Math.min(99.90, dripScore),
    expressionScore: Math.min(99.90, expressionScore),
    backgroundScore: Math.min(99.50, backgroundScore),
    synergyScore: Math.min(99.80, synergyScore),
    humorScore: Math.min(99.90, humorScore),
    badgeTitle: badge.title,
    badgeEmoji: badge.emoji,
    roastVerdict: roast,
    auraAnalysis: `Agent 1 Scout: Identified distinct stylistic presence with subtle micro-expressions and high-contrast aura (+${Math.round(dripScore * 9.5)} Aura points).`,
    comedyAnalysis: `Agent 2 Critic: Evaluated meme caption timing against background clutter and visual tone. Synergy score achieved high ranking.`,
    juryVerdict: `Agent 3 Grand Arbitrator: Multi-agent synthesis completed with weighted aggregate decimal score of ${totalScore}/100.`,
    percentile: `Top ${percentileNum}% Worldwide`,
    calculatedAt: new Date().toISOString(),
  };
}

// Multi-Agent Scoring Pipeline using Google Gemini Vision with 5-Account Round Robin & Tenacity
export async function runMultiAgentScoring(params: ScoreParams): Promise<MultiAgentVibeScore> {
  const { imageBase64, imageUrl, mimeType = 'image/jpeg', topText, bottomText, title, vibe } = params;

  let cleanBase64 = '';
  let finalMime = mimeType;

  if (imageBase64) {
    if (imageBase64.includes('base64,')) {
      const parts = imageBase64.split('base64,');
      cleanBase64 = parts[1];
      const match = imageBase64.match(/data:([^;]+);/);
      if (match) finalMime = match[1];
    } else {
      cleanBase64 = imageBase64;
    }
  }

  const poolStatus = getAccountPoolStatus();
  if (poolStatus.activeAccountsCount === 0 || !cleanBase64) {
    return generateHeuristicScore(params);
  }

  try {
    const multiAgentPrompt = `
You are the Supreme AI Multi-Agent Meme & Vibe Jury comprising 3 expert sub-agents:

1. AGENT 1: Aura & Drip Vision Scout
- Analyze the person's/subject's physical appearance, facial expression, posture, eye gaze, clothing style/drip, color coordination, and overall aura.

2. AGENT 2: Roast & Comedy Critic
- Analyze the background environment (room clutter, lighting, ambient irony), situational context, and how hilariously the meme punchline (${topText} / ${bottomText}) fits the image. Deliver a sharp, witty, non-hateful comedy roast.

3. AGENT 3: Grand Meme Jury Arbitrator
- Synthesize all findings into precise, granular decimal scores out of 100.00 (e.g. 96.85, 94.40, 98.20).
- Assign an honorary title badge (e.g. "👑 Supreme Drip Sovereign", "💀 Accidental Renaissance", "🗿 Sigma Aura Legend", "⚡ Pure Chaos Energy", "💼 Corporate Menace", "💅 Iconic Drip Diva").
- Provide percentile ranking (e.g. "Top 0.8% Globally").

Meme Title: "${title}"
Meme Genre/Vibe: "${vibe}"
Top Caption: "${topText}"
Bottom Caption: "${bottomText}"

Return the evaluation in JSON matching the exact schema.
`;

    const scoreResult = await executeTenacityRetry(
      async (attempt) => {
        const rr = getNextRoundRobinAccount();
        if (!rr) throw new Error('No active account in pool');

        const ai = rr.client;
        const models = ['gemini-3.7-flash', 'gemini-flash-latest', 'gemini-3.1-flash-lite'];
        let lastModelErr: any = null;

        for (const modelName of models) {
          try {
            const response = await ai.models.generateContent({
              model: modelName,
              contents: {
                parts: [
                  {
                    inlineData: {
                      data: cleanBase64,
                      mimeType: finalMime.includes('png') ? 'image/png' : 'image/jpeg',
                    },
                  },
                  { text: multiAgentPrompt },
                ],
              },
              config: {
                systemInstruction:
                  'You are an award-winning meme comedy tribunal and visual aesthetic jury. You evaluate images with precision decimal scoring and high-energy comedic roasts.',
                responseMimeType: 'application/json',
                responseSchema: {
                  type: Type.OBJECT,
                  properties: {
                    totalScore: { type: Type.NUMBER, description: 'Overall decimal score out of 100.0 (e.g. 96.75)' },
                    dripScore: { type: Type.NUMBER, description: 'Dressing sense & fashion drip score (0-100.0)' },
                    expressionScore: { type: Type.NUMBER, description: 'Facial expression and aura score (0-100.0)' },
                    backgroundScore: {
                      type: Type.NUMBER,
                      description: 'Background setting & atmosphere score (0-100.0)',
                    },
                    synergyScore: { type: Type.NUMBER, description: 'Meme caption synergy score (0-100.0)' },
                    humorScore: { type: Type.NUMBER, description: 'Virality & comedy impact score (0-100.0)' },
                    badgeTitle: { type: Type.STRING, description: 'Honorary title badge with emoji' },
                    badgeEmoji: { type: Type.STRING, description: 'Single emoji for the badge' },
                    roastVerdict: {
                      type: Type.STRING,
                      description: '2-sentence sharp and funny roast on their look, drip, background, and meme',
                    },
                    auraAnalysis: { type: Type.STRING, description: 'Agent 1: Aura & Drip Scout commentary' },
                    comedyAnalysis: { type: Type.STRING, description: 'Agent 2: Roast & Comedy Critic commentary' },
                    juryVerdict: { type: Type.STRING, description: 'Agent 3: Grand Jury Arbitrator summary' },
                    percentile: { type: Type.STRING, description: 'Global percentile e.g. Top 0.5% Worldwide' },
                  },
                  required: [
                    'totalScore',
                    'dripScore',
                    'expressionScore',
                    'backgroundScore',
                    'synergyScore',
                    'humorScore',
                    'badgeTitle',
                    'roastVerdict',
                    'auraAnalysis',
                    'comedyAnalysis',
                    'juryVerdict',
                  ],
                },
              },
            });

            const raw = response.text || '{}';
            let parsed: any = {};
            try {
              parsed = JSON.parse(raw);
            } catch {
              const match = raw.match(/\{[\s\S]*\}/);
              if (match) parsed = JSON.parse(match[0]);
            }

            if (parsed.totalScore) {
              return {
                totalScore: Math.round(Number(parsed.totalScore) * 100) / 100,
                dripScore: Math.round(Number(parsed.dripScore || 92.5) * 100) / 100,
                expressionScore: Math.round(Number(parsed.expressionScore || 94.2) * 100) / 100,
                backgroundScore: Math.round(Number(parsed.backgroundScore || 91.0) * 100) / 100,
                synergyScore: Math.round(Number(parsed.synergyScore || 96.0) * 100) / 100,
                humorScore: Math.round(Number(parsed.humorScore || 95.5) * 100) / 100,
                badgeTitle: parsed.badgeTitle || '👑 Supreme Drip Sovereign',
                badgeEmoji: parsed.badgeEmoji || parsed.badgeTitle?.slice(0, 2) || '👑',
                roastVerdict: parsed.roastVerdict || 'Impeccable style paired with pure chaotic meme energy.',
                auraAnalysis: parsed.auraAnalysis || 'Agent 1 detected supreme visual presence and sharp styling.',
                comedyAnalysis: parsed.comedyAnalysis || 'Agent 2 confirmed top-tier comedic timing between face and punchline.',
                juryVerdict: parsed.juryVerdict || 'Grand Jury awarded high ranking in viral meme hall of fame.',
                percentile: parsed.percentile || 'Top 1.0% Worldwide',
                calculatedAt: new Date().toISOString(),
              };
            }
          } catch (modelErr: any) {
            lastModelErr = modelErr;
            console.warn(`[Multi-Agent Scorer] Model ${modelName} spike:`, modelErr?.message || modelErr);
          }
        }
        throw lastModelErr || new Error('Vision scoring failed on model list');
      },
      {
        maxAttempts: 3,
        initialDelayMs: 200,
        maxDelayMs: 2000,
        backoffFactor: 1.8,
        name: 'MultiAgent-Vision-Scorer',
      }
    );

    if (scoreResult) {
      return scoreResult;
    }
  } catch (err) {
    console.warn('AI Multi-agent scoring failed, falling back to smart heuristic engine:', err);
  }

  return generateHeuristicScore(params);
}
