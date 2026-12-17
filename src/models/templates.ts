export interface TodoTemplate {
  id: string;
  name: string;
  emoji: string;
  description: string;
  tasks: string[];
}

// One-tap healthy routines that add tasks to the selected day.
export const HEALTHY_TEMPLATES: TodoTemplate[] = [
  {
    id: 'morning-reset',
    name: 'Morning Reset',
    emoji: '🌅',
    description: 'Gentle start to the day',
    tasks: [
      'Drink a glass of water',
      '10-minute stretch',
      '5 minutes of sunlight',
      'Write 3 lines in journal',
    ],
  },
  {
    id: 'productive-workday',
    name: 'Productive Workday',
    emoji: '💼',
    description: 'Focused, balanced work',
    tasks: [
      'Pick top 3 priorities',
      '90-minute deep-work block',
      'Batch-reply to messages',
      'Take a 5-minute movement break',
      'Plan tomorrow before shutdown',
    ],
  },
  {
    id: 'self-care-sunday',
    name: 'Self-Care Sunday',
    emoji: '🫧',
    description: 'Slow down and recharge',
    tasks: [
      'Long walk outdoors',
      'Skincare / face mask',
      'Cook a nourishing meal',
      '2-hour digital detox',
      'Early, screen-free bedtime',
    ],
  },
  {
    id: 'clean-eating-day',
    name: 'Clean Eating Day',
    emoji: '🥗',
    description: 'Whole foods, no fuss',
    tasks: [
      'Protein + fiber breakfast',
      'Veggies at lunch',
      'Swap soda for water or tea',
      'Healthy dinner, no late snacks',
    ],
  },
];
