import fs from 'fs';
import path from 'path';
import { LeaderboardItem, UserProfile, MultiAgentVibeScore } from '../src/types';

// Set DATA_DIR to a persistent Render disk (for example /var/data) to keep
// the existing file-backed database across service restarts.
const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'memezy_db.json');

export interface DatabaseSchema {
  users: Record<string, UserProfile>;
  memes: LeaderboardItem[];
  concurrencyStats: {
    totalGenerations: number;
    totalUpvotes: number;
    activeSessions: number;
  };
}

// Initial seed data with authentic top 10 memes
const INITIAL_SEEDS: LeaderboardItem[] = [
  {
    id: 'seed-meme-1',
    userId: 'user-kabir-01',
    username: 'BabuBhaiya_99',
    userAvatar: '👑',
    originalImage: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500&auto=format&fit=crop&q=80',
    memeImage: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500&auto=format&fit=crop&q=80',
    topText: 'ME ENTERING THE OFFICE AFTER 3 WEEKS WFH:',
    bottomText: 'GAJAB BEIZZATI HAI YAAR... KAUN HAIN YEH LOG?',
    title: 'Supreme Corporate Entry',
    vibe: 'Desi Funny',
    score: {
      totalScore: 98.75,
      dripScore: 97.50,
      expressionScore: 99.40,
      backgroundScore: 98.10,
      synergyScore: 99.00,
      humorScore: 99.75,
      badgeTitle: '👑 Supreme Drip Sovereign',
      badgeEmoji: '👑',
      roastVerdict: 'The intense gaze screams corporate CEO, but the meme caption exposes the 3 AM instant ramen lifestyle.',
      auraAnalysis: 'Immaculate jawline geometry paired with a nonchalant smirk radiating +1000 aura.',
      comedyAnalysis: 'Flawless synergy between Desi corporate struggle and high-fashion model posture.',
      juryVerdict: 'Unanimous 1st Place verdict by Grand Jury Arbitrator. Instant viral classic.',
      percentile: 'Top 0.1% Globally',
      calculatedAt: '2026-08-28T00:10:00.000Z',
    },
    upvotes: 342,
    createdAt: '2026-08-27T18:45:00.000Z',
  },
  {
    id: 'seed-meme-2',
    userId: 'user-rohit-02',
    username: 'TechSharmaJi',
    userAvatar: '⚡',
    originalImage: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=500&auto=format&fit=crop&q=80',
    memeImage: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=500&auto=format&fit=crop&q=80',
    topText: 'IT WORKS ON MY MACHINE',
    bottomText: 'SO SHIP MY ENTIRE LAPTOP TO PRODUCTION',
    title: 'Senior Dev Logic',
    vibe: 'Tech Roast',
    score: {
      totalScore: 97.40,
      dripScore: 95.80,
      expressionScore: 98.20,
      backgroundScore: 96.60,
      synergyScore: 98.40,
      humorScore: 98.00,
      badgeTitle: '🗿 Sigma Dev Overlord',
      badgeEmoji: '🗿',
      roastVerdict: 'Button-down shirt says senior architect; eye bags say 48-hour continuous debugging bender.',
      auraAnalysis: 'Calculated squint with +850 aura of a developer who just pushed directly to main.',
      comedyAnalysis: 'Iconic software engineering coping mechanism matched with authentic tired smile.',
      juryVerdict: 'Certified Tech Gold by Grand Meme Jury.',
      percentile: 'Top 0.5% Globally',
      calculatedAt: '2026-08-27T16:20:00.000Z',
    },
    upvotes: 289,
    createdAt: '2026-08-27T16:20:00.000Z',
  },
  {
    id: 'seed-meme-3',
    userId: 'user-ananya-03',
    username: 'MemeChhavi',
    userAvatar: '🌸',
    originalImage: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=500&auto=format&fit=crop&q=80',
    memeImage: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=500&auto=format&fit=crop&q=80',
    topText: 'MUMMY: 5 BAJE UTHO SAB THEEK HO JAYEGA',
    bottomText: 'ME AWAKE AT 5 AM: STILL FULLY COOKED',
    title: 'Desi Universal Remedy',
    vibe: 'Desi Funny',
    score: {
      totalScore: 96.85,
      dripScore: 98.40,
      expressionScore: 96.20,
      backgroundScore: 94.80,
      synergyScore: 97.50,
      humorScore: 97.35,
      badgeTitle: '💅 Iconic Drip Diva',
      badgeEmoji: '💅',
      roastVerdict: 'Impeccable styling paired with an expression that has survived 10 family WhatsApp forwarded cures.',
      auraAnalysis: 'High-key fashion aesthetic with a subtle hint of generational trauma.',
      comedyAnalysis: 'Desi maternal advice vs biological reality delivered with peak comedic timing.',
      juryVerdict: 'Top Tier Viral Relatability Score.',
      percentile: 'Top 0.9% Globally',
      calculatedAt: '2026-08-27T14:15:00.000Z',
    },
    upvotes: 254,
    createdAt: '2026-08-27T14:15:00.000Z',
  },
  {
    id: 'seed-meme-4',
    userId: 'user-priya-04',
    username: 'DeluluQueen',
    userAvatar: '🦄',
    originalImage: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=500&auto=format&fit=crop&q=80',
    memeImage: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=500&auto=format&fit=crop&q=80',
    topText: 'STAGE 5 DELULU',
    bottomText: 'IS CURRENTLY MY ONLY SOLULU',
    title: 'Delulu Supreme',
    vibe: 'Gen-Z / Brainrot',
    score: {
      totalScore: 95.90,
      dripScore: 96.10,
      expressionScore: 97.00,
      backgroundScore: 93.50,
      synergyScore: 96.80,
      humorScore: 96.10,
      badgeTitle: '✨ Delusional Royalty',
      badgeEmoji: '✨',
      roastVerdict: 'Looking like a high-fashion runway model while maintaining an internal monologue of pure chaos.',
      auraAnalysis: 'Ethereal lighting combined with supreme unbothered confidence.',
      comedyAnalysis: 'Peak Gen-Z existential optimism matched to flawless photographic aesthetic.',
      juryVerdict: 'Exceptional visual balance and viral engagement score.',
      percentile: 'Top 1.4% Globally',
      calculatedAt: '2026-08-27T12:00:00.000Z',
    },
    upvotes: 219,
    createdAt: '2026-08-27T12:00:00.000Z',
  },
  {
    id: 'seed-meme-5',
    userId: 'user-vikram-05',
    username: 'ChaiAurCode',
    userAvatar: '☕',
    originalImage: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=500&auto=format&fit=crop&q=80',
    memeImage: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=500&auto=format&fit=crop&q=80',
    topText: 'RISHTEDAAR ASKING ABOUT PACKAGE:',
    bottomText: 'APUN HI BHAGWAN HAI (UNEMPLOYED EDITION)',
    title: 'Sacred Package Drama',
    vibe: 'Bollywood Drama',
    score: {
      totalScore: 95.30,
      dripScore: 93.40,
      expressionScore: 96.80,
      backgroundScore: 95.20,
      synergyScore: 95.90,
      humorScore: 95.20,
      badgeTitle: '💀 Accidental Renaissance',
      badgeEmoji: '💀',
      roastVerdict: 'Beard groomed like an OTT web series villain, bank account behaving like an unpaid intern.',
      auraAnalysis: 'Dramatic high-contrast gaze giving off intense Bollywood antihero energy.',
      comedyAnalysis: 'Relatable family tension elevated into cinematic satire.',
      juryVerdict: 'Grand Jury Desi Cultural Excellence Award.',
      percentile: 'Top 1.9% Globally',
      calculatedAt: '2026-08-27T09:30:00.000Z',
    },
    upvotes: 198,
    createdAt: '2026-08-27T09:30:00.000Z',
  },
  {
    id: 'seed-meme-6',
    userId: 'user-siddharth-06',
    username: 'LateNightCoder',
    userAvatar: '🌙',
    originalImage: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=500&auto=format&fit=crop&q=80',
    memeImage: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=500&auto=format&fit=crop&q=80',
    topText: 'PER MY PREVIOUS EMAIL',
    bottomText: 'WHICH YOU CLEARLY DID NOT READ IN 4K',
    title: 'Corporate Menace',
    vibe: 'Corporate Panic',
    score: {
      totalScore: 94.65,
      dripScore: 96.50,
      expressionScore: 93.80,
      backgroundScore: 94.00,
      synergyScore: 95.20,
      humorScore: 93.75,
      badgeTitle: '💼 Corporate Menace',
      badgeEmoji: '💼',
      roastVerdict: 'Suit says Fortune 500 board meeting, internal patience meter is hovering at -400.',
      auraAnalysis: 'Crisp corporate drip concealing lethal passive-aggressive email intentions.',
      comedyAnalysis: 'Universal workplace agony distilled into high-status visual contrast.',
      juryVerdict: 'Solid top tier office comedy representation.',
      percentile: 'Top 2.5% Globally',
      calculatedAt: '2026-08-27T08:10:00.000Z',
    },
    upvotes: 176,
    createdAt: '2026-08-27T08:10:00.000Z',
  },
  {
    id: 'seed-meme-7',
    userId: 'user-tanya-07',
    username: 'SideEyeExpert',
    userAvatar: '👀',
    originalImage: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=500&auto=format&fit=crop&q=80',
    memeImage: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=500&auto=format&fit=crop&q=80',
    topText: 'BOMBASTIC SIDE EYE',
    bottomText: 'CRIMINAL OFFENSIVE SIDE EYE',
    title: 'Supreme Side Eye',
    vibe: 'Gen-Z / Brainrot',
    score: {
      totalScore: 94.10,
      dripScore: 95.00,
      expressionScore: 98.00,
      backgroundScore: 90.50,
      synergyScore: 94.20,
      humorScore: 92.80,
      badgeTitle: '👀 Judgmental Oracle',
      badgeEmoji: '👀',
      roastVerdict: 'One glance could disintegrate 5 generations of questionable life decisions.',
      auraAnalysis: 'Angle of eye rotation delivers a devastating critique with zero words spoken.',
      comedyAnalysis: 'The quintessential internet reaction format executed with mathematical precision.',
      juryVerdict: 'Elite Expression Score.',
      percentile: 'Top 3.1% Globally',
      calculatedAt: '2026-08-26T22:00:00.000Z',
    },
    upvotes: 165,
    createdAt: '2026-08-26T22:00:00.000Z',
  },
  {
    id: 'seed-meme-8',
    userId: 'user-arjun-08',
    username: 'BTechSurvivor',
    userAvatar: '🎓',
    originalImage: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=500&auto=format&fit=crop&q=80',
    memeImage: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=500&auto=format&fit=crop&q=80',
    topText: 'ME AFTER STUDYING FOR EXACTLY 11 MINUTES:',
    bottomText: 'BHAI KYA KAR RAHA HAI TU? KUCH BHI?',
    title: 'Study Session Meltdown',
    vibe: 'Desi Funny',
    score: {
      totalScore: 93.80,
      dripScore: 92.00,
      expressionScore: 95.50,
      backgroundScore: 93.00,
      synergyScore: 94.70,
      humorScore: 93.80,
      badgeTitle: '⚡ Pure Chaos Energy',
      badgeEmoji: '⚡',
      roastVerdict: 'Trendy jacket, stylish scarf, and absolutely zero functional memory retention.',
      auraAnalysis: 'Urban streetwear look coupled with the hollow stare of exam week exhaustion.',
      comedyAnalysis: 'Classic student dilemma paired seamlessly with Ashneer Grover style self-roast.',
      juryVerdict: 'High Relatability Decimal Rating.',
      percentile: 'Top 3.8% Globally',
      calculatedAt: '2026-08-26T19:40:00.000Z',
    },
    upvotes: 149,
    createdAt: '2026-08-26T19:40:00.000Z',
  },
  {
    id: 'seed-meme-9',
    userId: 'user-aarav-09',
    username: 'ChaiLover_24',
    userAvatar: '🫖',
    originalImage: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=500&auto=format&fit=crop&q=80',
    memeImage: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=500&auto=format&fit=crop&q=80',
    topText: 'LOCKED IN',
    bottomText: 'YET COMPLETELY AND UTTERLY COOKED',
    title: 'Locked In Paradox',
    vibe: 'Emotional Damage',
    score: {
      totalScore: 93.25,
      dripScore: 94.10,
      expressionScore: 96.00,
      backgroundScore: 91.20,
      synergyScore: 92.70,
      humorScore: 92.25,
      badgeTitle: '🗿 Stoic Disaster',
      badgeEmoji: '🗿',
      roastVerdict: 'Looks like a philosopher contemplating the universe while failing to remember why he opened the fridge.',
      auraAnalysis: 'Deep moody monochrome aesthetics hiding complete mental blankness.',
      comedyAnalysis: 'Strong irony between high-art portraiture and raw human disorientation.',
      juryVerdict: 'Consistently high jury performance in emotional damage category.',
      percentile: 'Top 4.5% Globally',
      calculatedAt: '2026-08-26T15:20:00.000Z',
    },
    upvotes: 138,
    createdAt: '2026-08-26T15:20:00.000Z',
  },
  {
    id: 'seed-meme-10',
    userId: 'user-neha-10',
    username: 'WanderLustMeme',
    userAvatar: '🚀',
    originalImage: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500&auto=format&fit=crop&q=80',
    memeImage: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500&auto=format&fit=crop&q=80',
    topText: 'CONFIDENCE LEVEL: 100%',
    bottomText: 'ACTUAL SURVIVAL SKILLS: ERROR 404',
    title: 'Unearned Swagger',
    vibe: 'Savage Roast',
    score: {
      totalScore: 92.80,
      dripScore: 93.50,
      expressionScore: 94.00,
      backgroundScore: 91.00,
      synergyScore: 93.00,
      humorScore: 91.50,
      badgeTitle: '🔥 Savage Icon',
      badgeEmoji: '🔥',
      roastVerdict: 'Walking into every problem with supreme style and zero preparation.',
      auraAnalysis: 'Clean framing and radiant high-contrast lighting.',
      comedyAnalysis: 'Quintessential internet comedy formula executed with style.',
      juryVerdict: 'Rounding out the prestigious Global Top 10 Hall of Fame.',
      percentile: 'Top 5.0% Globally',
      calculatedAt: '2026-08-26T11:00:00.000Z',
    },
    upvotes: 124,
    createdAt: '2026-08-26T11:00:00.000Z',
  },
];

let dbMemory: DatabaseSchema | null = null;

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadDatabase(): DatabaseSchema {
  if (dbMemory) return dbMemory;

  ensureDataDir();

  if (!fs.existsSync(DB_FILE)) {
    const initialDb: DatabaseSchema = {
      users: {
        'user-kabir-01': {
          id: 'user-kabir-01',
          username: 'BabuBhaiya_99',
          avatar: '👑',
          bio: 'Creating memes at 3 AM since 2018',
          totalMemes: 18,
          totalPoints: 1740,
          bestScore: 98.75,
          rankBadge: '👑 Grand Meme Master',
          joinedAt: '2026-08-01T00:00:00.000Z',
        },
        'user-rohit-02': {
          id: 'user-rohit-02',
          username: 'TechSharmaJi',
          avatar: '⚡',
          bio: 'Writing code and memeing in Hinglish',
          totalMemes: 14,
          totalPoints: 1320,
          bestScore: 97.40,
          rankBadge: '⚡ Elite Drip King',
          joinedAt: '2026-08-05T00:00:00.000Z',
        },
        'user-ananya-03': {
          id: 'user-ananya-03',
          username: 'MemeChhavi',
          avatar: '🌸',
          bio: 'Professional Desi humor curator',
          totalMemes: 12,
          totalPoints: 1140,
          bestScore: 96.85,
          rankBadge: '🌸 Viral Sensation',
          joinedAt: '2026-08-10T00:00:00.000Z',
        },
      },
      memes: INITIAL_SEEDS,
      concurrencyStats: {
        totalGenerations: 4890,
        totalUpvotes: 1890,
        activeSessions: 1000,
      },
    };

    saveDatabaseSync(initialDb);
    dbMemory = initialDb;
    return initialDb;
  }

  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    dbMemory = JSON.parse(raw);
    return dbMemory!;
  } catch (err) {
    console.error('Failed to parse database file, resetting to initial seed:', err);
    const initialDb: DatabaseSchema = {
      users: {},
      memes: INITIAL_SEEDS,
      concurrencyStats: { totalGenerations: 4890, totalUpvotes: 1890, activeSessions: 1000 },
    };
    dbMemory = initialDb;
    return initialDb;
  }
}

// Atomic synchronous save
export function saveDatabaseSync(data: DatabaseSchema): void {
  ensureDataDir();
  const tempFile = `${DB_FILE}.tmp.${Date.now()}`;
  try {
    fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tempFile, DB_FILE);
    dbMemory = data;
  } catch (err) {
    console.error('Database write error:', err);
  }
}

// Get Top 10 Leaderboard items with filtering
export function getTop10Leaderboard(filter: 'all' | 'today' | 'drip' | 'roast' = 'all'): LeaderboardItem[] {
  const db = loadDatabase();
  let list = [...db.memes];

  if (filter === 'today') {
    const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
    const recent = list.filter((m) => new Date(m.createdAt).getTime() >= oneDayAgo);
    list = recent.length >= 5 ? recent : list;
  } else if (filter === 'drip') {
    list.sort((a, b) => (b.score?.dripScore || 0) - (a.score?.dripScore || 0));
  } else if (filter === 'roast') {
    list.sort((a, b) => (b.score?.humorScore || 0) - (a.score?.humorScore || 0));
  } else {
    // default: all time highest totalScore
    list.sort((a, b) => (b.score?.totalScore || 0) - (a.score?.totalScore || 0));
  }

  return list.slice(0, 10);
}

// Save a new meme generation record & update user profile points
export function saveMemeRecord(params: {
  userId: string;
  username: string;
  userAvatar?: string;
  originalImage: string;
  memeImage: string;
  topText: string;
  bottomText: string;
  title: string;
  vibe: string;
  score: MultiAgentVibeScore;
}): LeaderboardItem {
  const db = loadDatabase();

  const memeId = `meme-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  const avatar = params.userAvatar || '🔥';

  const newMeme: LeaderboardItem = {
    id: memeId,
    userId: params.userId,
    username: params.username || 'AnonymousMemeLord',
    userAvatar: avatar,
    originalImage: params.originalImage,
    memeImage: params.memeImage,
    topText: params.topText,
    bottomText: params.bottomText,
    title: params.title || 'Epic AI Meme',
    vibe: params.vibe || 'Viral Comedy',
    score: params.score,
    upvotes: 1,
    createdAt: new Date().toISOString(),
  };

  // Insert meme at beginning
  db.memes.unshift(newMeme);

  // Keep top 100 in database
  if (db.memes.length > 100) {
    db.memes = db.memes.slice(0, 100);
  }

  // Update or create user profile
  const user = db.users[params.userId] || {
    id: params.userId,
    username: params.username,
    avatar: avatar,
    totalMemes: 0,
    totalPoints: 0,
    bestScore: 0,
    rankBadge: '🌟 Rising Meme Star',
    joinedAt: new Date().toISOString(),
  };

  user.totalMemes += 1;
  user.totalPoints += Math.round(params.score.totalScore * 10);
  if (params.score.totalScore > user.bestScore) {
    user.bestScore = params.score.totalScore;
  }

  if (user.bestScore >= 98.0) {
    user.rankBadge = '👑 Grand Meme Sovereign';
  } else if (user.bestScore >= 95.0) {
    user.rankBadge = '⚡ Supreme Drip Master';
  } else if (user.bestScore >= 90.0) {
    user.rankBadge = '🔥 Elite Meme Creator';
  }

  db.users[params.userId] = user;
  db.concurrencyStats.totalGenerations += 1;

  saveDatabaseSync(db);
  return newMeme;
}

// Helper to normalize phone numbers (extracts pure digits for unique index comparison)
export function normalizePhoneNumber(phone?: string): string {
  if (!phone) return '';
  return phone.replace(/\D/g, '');
}

// Backward compatibility alias
export const normalizeIndianPhoneNumber = normalizePhoneNumber;

export function formatIndianPhoneNumber(digits: string): string {
  return digits || '';
}

export interface UserAuthResult {
  success: boolean;
  user?: UserProfile;
  error?: 'username_taken' | 'phone_taken' | 'invalid_input' | 'general';
  message?: string;
}

export function checkUsernameAvailability(username: string, phoneNumber?: string): { 
  available: boolean; 
  isOwner?: boolean; 
  existingUser?: Partial<UserProfile>;
  message?: string 
} {
  const db = loadDatabase();
  const clean = username.trim().toLowerCase().replace(/^@/, '');
  if (!clean || clean.length < 3) {
    return { available: false, message: 'Username must be at least 3 characters long.' };
  }
  const existing = Object.values(db.users).find((u) => u.username.toLowerCase() === clean);
  if (existing) {
    if (phoneNumber) {
      const normalizedPhone = normalizePhoneNumber(phoneNumber);
      if (existing.phoneNumber && normalizePhoneNumber(existing.phoneNumber) === normalizedPhone) {
        return { 
          available: true, 
          isOwner: true, 
          existingUser: { 
            id: existing.id,
            username: existing.username, 
            name: existing.name, 
            avatar: existing.avatar,
            phoneNumber: existing.phoneNumber,
            rankBadge: existing.rankBadge
          },
          message: 'Welcome back! You can sign in to this account.' 
        };
      }
    }
    return { available: false, message: 'This username is already taken by someone. Please choose another username.' };
  }
  return { available: true, message: 'Username is available!' };
}

export function loginOrRegisterUser(params: {
  username: string;
  name: string;
  phoneNumber: string;
  avatar?: string;
}): UserAuthResult {
  const db = loadDatabase();
  const cleanUsername = params.username.trim().replace(/^@/, '');
  const cleanName = params.name.trim();
  const rawPhone = params.phoneNumber.trim();
  const normalizedPhone = normalizePhoneNumber(rawPhone);

  if (!cleanUsername || cleanUsername.length < 3) {
    return {
      success: false,
      error: 'invalid_input',
      message: 'Username must be at least 3 characters long.',
    };
  }

  // Validate phone number: can be any format but must have at least 4 digits
  if (!rawPhone || normalizedPhone.length < 4) {
    return {
      success: false,
      error: 'invalid_input',
      message: 'Please enter a valid phone number (at least 4 digits, any format supported).',
    };
  }

  // Find if username already exists (case-insensitive)
  const existingUserByUsername = Object.values(db.users).find(
    (u) => u.username.toLowerCase() === cleanUsername.toLowerCase()
  );

  // Find if phone number already exists (comparing normalized digits)
  const existingUserByPhone = Object.values(db.users).find((u) => {
    if (!u.phoneNumber) return false;
    return normalizePhoneNumber(u.phoneNumber) === normalizedPhone;
  });

  // Case 1: Both username and phone match the same existing account -> Allow re-login
  if (existingUserByUsername && existingUserByPhone && existingUserByUsername.id === existingUserByPhone.id) {
    if (params.avatar) existingUserByUsername.avatar = params.avatar;
    if (cleanName) existingUserByUsername.name = cleanName;
    existingUserByUsername.phoneNumber = rawPhone;
    saveDatabaseSync(db);
    return { success: true, user: existingUserByUsername };
  }

  // Case 2: Username already exists and belongs to a different account -> REJECT (Username taken)
  if (existingUserByUsername) {
    return {
      success: false,
      error: 'username_taken',
      message: 'This username is already taken by someone. Please choose another username.',
    };
  }

  // Case 3: Phone number already registered under a different username -> REJECT (Phone taken)
  if (existingUserByPhone) {
    return {
      success: false,
      error: 'phone_taken',
      message: `This phone number is already registered with another account (@${existingUserByPhone.username}). Please enter your unique phone number.`,
    };
  }

  // Case 4: Brand new unique registration
  const newId = `user-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const newUser: UserProfile = {
    id: newId,
    username: cleanUsername,
    name: cleanName || cleanUsername,
    phoneNumber: rawPhone,
    avatar: params.avatar || '👑',
    totalMemes: 0,
    totalPoints: 0,
    bestScore: 0,
    rankBadge: '🌟 Rising Meme Star',
    joinedAt: new Date().toISOString(),
  };

  db.users[newId] = newUser;
  saveDatabaseSync(db);
  return { success: true, user: newUser };
}

// Update logged in user profile with uniqueness checking for username and phone number
export function updateUserProfile(params: {
  userId: string;
  username?: string;
  name?: string;
  phoneNumber?: string;
  avatar?: string;
}): UserAuthResult {
  const db = loadDatabase();
  const user = db.users[params.userId];
  if (!user) {
    // If not found by direct ID, try finding by username
    const foundByUsername = Object.values(db.users).find(
      (u) => params.username && u.username.toLowerCase() === params.username.toLowerCase()
    );
    if (!foundByUsername) {
      return {
        success: false,
        error: 'invalid_input',
        message: 'User profile not found.',
      };
    }
    return updateUserProfile({ ...params, userId: foundByUsername.id });
  }

  // Check username uniqueness if changed
  if (params.username) {
    const cleanUsername = params.username.trim().replace(/^@/, '');
    if (cleanUsername.length < 3) {
      return {
        success: false,
        error: 'invalid_input',
        message: 'Username must be at least 3 characters long.',
      };
    }
    const usernameTakenByOther = Object.values(db.users).find(
      (u) => u.id !== user.id && u.username.toLowerCase() === cleanUsername.toLowerCase()
    );
    if (usernameTakenByOther) {
      return {
        success: false,
        error: 'username_taken',
        message: `Username @${cleanUsername} is already taken by another user. Please choose another handle.`,
      };
    }
    user.username = cleanUsername;
  }

  // Check phone number uniqueness if changed
  if (params.phoneNumber !== undefined) {
    const rawPhone = params.phoneNumber.trim();
    if (!rawPhone) {
      return {
        success: false,
        error: 'invalid_input',
        message: 'Phone number cannot be empty.',
      };
    }
    const normalized = normalizePhoneNumber(rawPhone);
    if (normalized.length < 4) {
      return {
        success: false,
        error: 'invalid_input',
        message: 'Phone number must contain at least 4 digits.',
      };
    }
    const phoneTakenByOther = Object.values(db.users).find(
      (u) => u.id !== user.id && u.phoneNumber && normalizePhoneNumber(u.phoneNumber) === normalized
    );
    if (phoneTakenByOther) {
      return {
        success: false,
        error: 'phone_taken',
        message: `This phone number is already registered to another account (@${phoneTakenByOther.username}). Each phone number must be unique.`,
      };
    }
    user.phoneNumber = rawPhone;
  }

  if (params.name !== undefined) {
    user.name = params.name.trim() || user.username;
  }

  if (params.avatar !== undefined) {
    user.avatar = params.avatar;
  }

  // Update in database
  db.users[user.id] = user;

  // Sync author details in all memes created by this user
  db.memes.forEach((m) => {
    if (m.userId === user.id) {
      m.username = user.username;
      m.userAvatar = user.avatar;
    }
  });

  saveDatabaseSync(db);
  return { success: true, user };
}

// User login or profile retrieval
export function getOrCreateUser(
  username: string, 
  avatar: string = '🔥',
  name?: string,
  phoneNumber?: string
): UserProfile {
  const result = loginOrRegisterUser({
    username,
    name: name || username,
    phoneNumber: phoneNumber || '9876543210',
    avatar,
  });
  if (result.user) return result.user;

  const db = loadDatabase();
  const cleanUsername = username.trim() || 'MemeLord';
  const existingUserId = Object.keys(db.users).find(
    (uid) => db.users[uid].username.toLowerCase() === cleanUsername.toLowerCase()
  );
  if (existingUserId) return db.users[existingUserId];

  const newId = `user-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const newUser: UserProfile = {
    id: newId,
    username: cleanUsername,
    name: name ? name.trim() : cleanUsername,
    phoneNumber: phoneNumber ? formatIndianPhoneNumber(phoneNumber) : undefined,
    avatar: avatar || '👑',
    totalMemes: 0,
    totalPoints: 0,
    bestScore: 0,
    rankBadge: '🌟 Rising Meme Star',
    joinedAt: new Date().toISOString(),
  };
  db.users[newId] = newUser;
  saveDatabaseSync(db);
  return newUser;
}

// Upvote meme
export function upvoteMeme(memeId: string): LeaderboardItem | null {
  const db = loadDatabase();
  const meme = db.memes.find((m) => m.id === memeId);
  if (meme) {
    meme.upvotes += 1;
    db.concurrencyStats.totalUpvotes += 1;
    saveDatabaseSync(db);
    return meme;
  }
  return null;
}
