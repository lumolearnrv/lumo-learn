// Buddy catalog: species, evolution forms, accessories and how they unlock.
// All art is original SVG drawn in src/app/Buddy.jsx (no third-party art, no licensing risk).
export const SPECIES = {
  fenn: { id: 'fenn', name: 'Fennick', blurb: 'A curious little fox with a big imagination.', hue: 24, stages: ['Fennick', 'Fennix', 'Fennaros'] },
  blob: { id: 'blob', name: 'Blobbit', blurb: 'A bouncy, squishy blob that loves puzzles.', hue: 170, stages: ['Blobbit', 'Blobblaze', 'Blobarch'] },
  hoot: { id: 'hoot', name: 'Hootle', blurb: 'A wise young owl who notices everything.', hue: 265, stages: ['Hootle', 'Hootrix', 'Hootaris'] },
  drake: { id: 'drake', name: 'Drakelet', blurb: 'A tiny dragon with a very brave heart.', hue: 140, stages: ['Drakelet', 'Drakon', 'Drakonyx'] },
};
export const SPECIES_IDS = Object.keys(SPECIES);

// Final-form "branch" depends on the child's strongest dimension when they reach stage 3.
export const FORMS = {
  math: { label: 'Gear Form', color: '#3b82f6', blurb: 'Powered by numbers. Born from a love of Math.' },
  reading: { label: 'Scroll Form', color: '#10b981', blurb: 'Wise and well-read. Born from a love of Reading.' },
  science: { label: 'Atom Form', color: '#f59e0b', blurb: 'Curious and bright. Born from a love of Science.' },
  reasoning: { label: 'Prism Form', color: '#8b5cf6', blurb: 'Sharp and clever. Born from a love of Reasoning.' },
};

export const HUES = [
  { id: 'sunrise', label: 'Sunrise', hue: 24 }, { id: 'ocean', label: 'Ocean', hue: 200 }, { id: 'forest', label: 'Forest', hue: 145 },
  { id: 'grape', label: 'Grape', hue: 265 }, { id: 'rose', label: 'Rose', hue: 345 }, { id: 'gold', label: 'Gold', hue: 45 },
];

export const SLOTS = [
  { id: 'hat', label: 'Hats', icon: '🎩' }, { id: 'face', label: 'Glasses', icon: '🕶️' }, { id: 'neck', label: 'Neck', icon: '🧣' },
  { id: 'back', label: 'Back', icon: '🦸' }, { id: 'hand', label: 'Held', icon: '🪄' }, { id: 'bg', label: 'Scenes', icon: '🏞️' }, { id: 'aura', label: 'Auras', icon: '✨' },
];

// unlock: { level } and/or { badge } must be satisfied; price is in coins (0 = free once unlocked).
export const ACCESSORIES = [
  { id: 'cap', slot: 'hat', name: 'Sporty Cap', price: 40 },
  { id: 'beanie', slot: 'hat', name: 'Cozy Beanie', price: 60 },
  { id: 'party', slot: 'hat', name: 'Party Hat', price: 80 },
  { id: 'wizard', slot: 'hat', name: 'Wizard Hat', price: 150, unlock: { level: 4 } },
  { id: 'crown', slot: 'hat', name: 'Golden Crown', price: 260, unlock: { level: 8 } },
  { id: 'grad', slot: 'hat', name: 'Scholar Cap', price: 0, unlock: { badge: 'first-session' }, note: 'Earn it: finish your first session' },
  { id: 'halo', slot: 'hat', name: 'Shiny Halo', price: 0, unlock: { badge: 'streak-7' }, note: 'Earn it: 7-day streak' },
  { id: 'glasses', slot: 'face', name: 'Round Glasses', price: 50 },
  { id: 'shades', slot: 'face', name: 'Star Shades', price: 110, unlock: { level: 3 } },
  { id: 'goggles', slot: 'face', name: 'Lab Goggles', price: 0, unlock: { badge: 'science-5' }, note: 'Earn it: Science level 5' },
  { id: 'scarf', slot: 'neck', name: 'Warm Scarf', price: 40 },
  { id: 'bowtie', slot: 'neck', name: 'Bow Tie', price: 70 },
  { id: 'medal', slot: 'neck', name: 'Gold Medal', price: 0, unlock: { badge: 'perfect' }, note: 'Earn it: a perfect round' },
  { id: 'cape', slot: 'back', name: 'Hero Cape', price: 120, unlock: { level: 3 } },
  { id: 'backpack', slot: 'back', name: 'Explorer Pack', price: 90 },
  { id: 'wings', slot: 'back', name: 'Fairy Wings', price: 240, unlock: { level: 6 } },
  { id: 'book', slot: 'hand', name: 'Big Book', price: 0, unlock: { badge: 'reading-5' }, note: 'Earn it: Reading level 5' },
  { id: 'wand', slot: 'hand', name: 'Star Wand', price: 130, unlock: { level: 4 } },
  { id: 'telescope', slot: 'hand', name: 'Telescope', price: 150, unlock: { level: 5 } },
  { id: 'flask', slot: 'hand', name: 'Bubbly Flask', price: 90 },
  { id: 'trophy', slot: 'hand', name: 'Trophy', price: 0, unlock: { badge: 'fifty-sessions' }, note: 'Earn it: 50 sessions' },
  { id: 'meadow', slot: 'bg', name: 'Sunny Meadow', price: 80 },
  { id: 'sunset', slot: 'bg', name: 'Sunset Beach', price: 140, unlock: { level: 3 } },
  { id: 'ocean', slot: 'bg', name: 'Deep Ocean', price: 180, unlock: { level: 5 } },
  { id: 'night', slot: 'bg', name: 'Starry Night', price: 200, unlock: { level: 6 } },
  { id: 'space', slot: 'bg', name: 'Outer Space', price: 0, unlock: { badge: 'level-10' }, note: 'Earn it: reach level 10' },
  { id: 'sparkles', slot: 'aura', name: 'Sparkles', price: 150, unlock: { level: 4 } },
  { id: 'hearts', slot: 'aura', name: 'Floating Hearts', price: 180, unlock: { level: 5 } },
  { id: 'rainbow', slot: 'aura', name: 'Rainbow Ring', price: 0, unlock: { badge: 'all-6' }, note: 'Earn it: level 6 in all four areas' },
];
export const ACC_BY_ID = Object.fromEntries(ACCESSORIES.map((a) => [a.id, a]));

export function accessoryStatus(acc, progress, levelNow) {
  const owned = (progress.buddy?.owned || []).includes(acc.id);
  if (owned) return { owned: true, locked: false };
  const u = acc.unlock || {};
  const needLevel = u.level && levelNow < u.level;
  const needBadge = u.badge && !(progress.badges || []).includes(u.badge);
  if (needLevel || needBadge) return { owned: false, locked: true, reason: needBadge ? (acc.note || 'Earn a badge to unlock') : `Unlocks at level ${u.level}` };
  return { owned: false, locked: false };
}

export const STARTER_PACK = ['cap', 'meadow'];
export const freshBuddy = (species = 'fenn', name = null) => ({
  species, name: name || SPECIES[species].name, hue: SPECIES[species].hue, stage: 1, form: null,
  owned: [...STARTER_PACK], equipped: { hat: 'cap', bg: 'meadow' },
});
