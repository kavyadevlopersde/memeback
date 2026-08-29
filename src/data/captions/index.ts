import { CaptionChoice, ExpressionMood, HumorTone, CaptionLanguage } from '../../types';
import { DESI_HINGLISH_CAPTIONS } from './desi';
import { PURE_HINDI_CAPTIONS } from './hindi';
import { BOLLYWOOD_CAPTIONS } from './bollywood';
import { ROAST_CAPTIONS } from './roast';
import { TECH_CAPTIONS } from './tech';
import { CORPORATE_CAPTIONS } from './corporate';
import { BRAINROT_CAPTIONS } from './brainrot';
import { RELATABLE_CAPTIONS } from './relatable';
import { SARCASTIC_CAPTIONS } from './sarcastic';
import { ABSURD_WHOLESOME_CAPTIONS } from './absurd';

export interface MasterCaptionItem extends CaptionChoice {
  category: string;
}

export const EXPRESSION_OPTIONS: Array<{
  id: ExpressionMood;
  label: string;
  emoji: string;
  description: string;
}> = [
  { id: 'all', label: 'All Expressions', emoji: '✨', description: 'Show punchlines across all moods' },
  { id: 'shocked', label: 'Shocked / Jaw Drop', emoji: '😲', description: 'Wide eyes, stunned disbelief & pure shock' },
  { id: 'smug', label: 'Smug / Chad Flex', emoji: '😏', description: 'Overconfident, superior, 25 din mein double' },
  { id: 'crying_inside', label: 'Crying Inside / Pain', emoji: '💀', description: 'Gajab beizzati, emotional damage, fake smile' },
  { id: 'angry', label: 'Rage / Furious', emoji: '😡', description: 'Control Uday, clenching fist, pure violence' },
  { id: 'side_eye', label: 'Side Eye / Judging', emoji: '👀', description: 'Dekh raha hai Binod, suspicious, judging you' },
  { id: 'confused', label: 'Confused / Buffering', emoji: '😵‍💫', description: 'Arey kehna kya chahte ho?, lost in thought' },
  { id: 'scheming', label: 'Scheming / Mastermind', emoji: '😈', description: 'Plotting chaos, midnight mischief, villain arc' },
  { id: 'exhausted', label: 'Exhausted / Done', emoji: '😴', description: 'Monday morning, 1% battery, Victorian ghost' },
  { id: 'euphoric', label: 'Euphoric / Bliss', emoji: '🥳', description: 'Pure dopamine, hot samosa, salary credited' },
];

export const ALL_VIRAL_CAPTIONS: MasterCaptionItem[] = [
  ...DESI_HINGLISH_CAPTIONS.map(c => ({ ...c, category: 'desi_hinglish' })),
  ...PURE_HINDI_CAPTIONS.map(c => ({ ...c, category: 'desi_hindi' })),
  ...BOLLYWOOD_CAPTIONS.map(c => ({ ...c, category: 'bollywood' })),
  ...ROAST_CAPTIONS.map(c => ({ ...c, category: 'roast' })),
  ...TECH_CAPTIONS.map(c => ({ ...c, category: 'tech' })),
  ...CORPORATE_CAPTIONS.map(c => ({ ...c, category: 'corporate' })),
  ...BRAINROT_CAPTIONS.map(c => ({ ...c, category: 'brainrot' })),
  ...RELATABLE_CAPTIONS.map(c => ({ ...c, category: 'relatable' })),
  ...SARCASTIC_CAPTIONS.map(c => ({ ...c, category: 'sarcastic' })),
  ...ABSURD_WHOLESOME_CAPTIONS.filter(c => c.vibe === 'Wholesome Twist').map(c => ({ ...c, category: 'wholesome' })),
  ...ABSURD_WHOLESOME_CAPTIONS.filter(c => c.vibe !== 'Wholesome Twist').map(c => ({ ...c, category: 'absurd' })),
  ...ROAST_CAPTIONS.filter((_, idx) => idx % 2 === 0).map(c => ({ ...c, id: `emo-${c.id}`, category: 'emotional_damage', vibe: 'Emotional Damage' })),
];

/**
 * Filter and retrieve non-repeating captions strictly tailored by tone and language preference
 */
export function getFilteredCaptions({
  tone,
  language = 'mixed',
  expression = 'all',
  count = 6,
  excludedIds = new Set<string>(),
}: {
  tone?: HumorTone;
  language?: CaptionLanguage;
  expression?: ExpressionMood | string;
  count?: number;
  excludedIds?: Set<string>;
}): CaptionChoice[] {
  const normExcludes = new Set<string>();
  excludedIds.forEach(id => normExcludes.add(id.toUpperCase().trim()));

  // 1. If tone is provided, strictly filter to that tone's dedicated pool
  let tonePool = tone
    ? ALL_VIRAL_CAPTIONS.filter(item => item.category === tone)
    : ALL_VIRAL_CAPTIONS;

  if (tonePool.length === 0) {
    tonePool = ALL_VIRAL_CAPTIONS;
  }

  // 2. Filter out already seen items
  let eligible = tonePool.filter(
    item =>
      !normExcludes.has(item.id.toUpperCase().trim()) &&
      !normExcludes.has(item.topText.toUpperCase().trim()) &&
      !normExcludes.has(item.bottomText.toUpperCase().trim())
  );

  // If eligible is depleted for this tone, re-allow unseen from the tone pool
  if (eligible.length < count) {
    eligible = [...tonePool];
  }

  // 3. Language prioritization within tone
  let prioritized = eligible;
  if (language === 'hindi') {
    const hindiMatches = eligible.filter(
      item => item.language === 'hindi' || /[\u0900-\u097F]/.test(item.topText + item.bottomText)
    );
    if (hindiMatches.length >= count) prioritized = hindiMatches;
  } else if (language === 'hinglish') {
    const hinglishMatches = eligible.filter(
      item => item.language === 'hinglish' || item.category === 'desi_hinglish' || item.category === 'bollywood'
    );
    if (hinglishMatches.length >= count) prioritized = hinglishMatches;
  } else if (language === 'english') {
    const englishMatches = eligible.filter(item => item.language === 'english');
    if (englishMatches.length >= count) prioritized = englishMatches;
  }

  // 4. Shuffle and pick
  const shuffled = [...prioritized].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}
