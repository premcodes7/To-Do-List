// Original calming 5-7-5 hydration haikus that shift with daily water progress.

export interface HydrationHaiku {
  lines: [string, string, string];
  mood: string;
}

export interface HaikuStage {
  id: 'empty' | 'begin' | 'midway' | 'near' | 'full';
  label: string;
  verses: HydrationHaiku[];
}

export const HYDRATION_HAIKUS: HaikuStage[] = [
  {
    id: 'empty',
    label: 'First Sip Awaits',
    verses: [
      {
        mood: 'Dawn stillness',
        lines: ['Empty glass awaits', 'morning sun warms quiet stone', 'first sip wakes the day.'],
      },
      {
        mood: 'Quiet start',
        lines: ['Dew sleeps on the leaf', 'body asks for gentle rain', 'pour a cooling start.'],
      },
    ],
  },
  {
    id: 'begin',
    label: 'Ripples Begin',
    verses: [
      {
        mood: 'Soft wake-up',
        lines: ['Clear drop meets dry earth', 'quiet ripple spreads inside', 'patience finds its flow.'],
      },
      {
        mood: 'Morning stream',
        lines: ['Cool glass in my hand', 'steady sips renew the mind', 'day begins to shine.'],
      },
    ],
  },
  {
    id: 'midway',
    label: 'Halfway Stream',
    verses: [
      {
        mood: 'Steady rhythm',
        lines: ['Halfway through the stream', 'steady breath and lifted mind', 'cool light fills the room.'],
      },
      {
        mood: 'Clear horizon',
        lines: ['River bends in gold', 'every cup brings softer calm', 'keep your gentle pace.'],
      },
    ],
  },
  {
    id: 'near',
    label: 'Nearly Full',
    verses: [
      {
        mood: 'Golden shore',
        lines: ['Nearly to the brim', 'soft waves catch the afternoon', 'calm flows through your veins.'],
      },
      {
        mood: 'Last stretch',
        lines: ['Clouds drift slow and light', 'just a little rain remains', 'well-kept promises.'],
      },
    ],
  },
  {
    id: 'full',
    label: 'Full Tide',
    verses: [
      {
        mood: 'Balanced calm',
        lines: ['Full tide softly rests', 'body thanked and spirit bright', 'peace in every cup.'],
      },
      {
        mood: 'Evening stillness',
        lines: ['Silver mirror pool', 'daily thirst has met its home', 'rest easy tonight.'],
      },
    ],
  },
];

export function stageForPercent(pct: number): HaikuStage {
  if (pct <= 0) return HYDRATION_HAIKUS[0];
  if (pct < 40) return HYDRATION_HAIKUS[1];
  if (pct < 70) return HYDRATION_HAIKUS[2];
  if (pct < 100) return HYDRATION_HAIKUS[3];
  return HYDRATION_HAIKUS[4];
}

export const QUICK_VESSELS = [
  { id: 'tea', label: 'Tea Cup', ml: 150, desc: 'Light sip' },
  { id: 'glass', label: 'Glass', ml: 250, desc: 'Standard cup' },
  { id: 'mug', label: 'Tumbler', ml: 350, desc: 'Desk pour' },
  { id: 'bottle', label: 'Bottle', ml: 500, desc: 'Full refill' },
  { id: 'flask', label: 'Flask', ml: 750, desc: 'Long walk' },
] as const;
