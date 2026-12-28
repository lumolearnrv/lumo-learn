// Buddy catalog: species, evolution forms, accessories and how they unlock.
// All art is original SVG drawn in src/app/Buddy.jsx (no third-party art, no licensing risk).
export const SPECIES = {
  fenn: { id: 'fenn', name: 'Fennick', blurb: 'A curious little fox with a big imagination.', hue: 24, stages: ['Fennick', 'Fennix', 'Fennaros', 'Fennarex', 'Fennaliss'] },
  blob: { id: 'blob', name: 'Blobbit', blurb: 'A bouncy, squishy blob that loves puzzles.', hue: 170, stages: ['Blobbit', 'Blobblaze', 'Blobarch', 'Blobstar', 'Blobnova'] },
  hoot: { id: 'hoot', name: 'Hootle', blurb: 'A wise young owl who notices everything.', hue: 265, stages: ['Hootle', 'Hootrix', 'Hootaris', 'Hootarch', 'Hootsage'] },
  drake: { id: 'drake', name: 'Drakelet', blurb: 'A tiny dragon with a very brave heart.', hue: 140, stages: ['Drakelet', 'Drakon', 'Drakonyx', 'Drakoryn', 'Drakolord'] },
};
export const SPECIES_IDS = Object.keys(SPECIES);

// The "form" (branch) depends on the child's strongest dimension when they reach stage 3. Stages 4 and 5 keep that form and add glow, stars and rays.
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
// ---- v0.6 additions ----
ACCESSORIES.push(
  // hats
  { id: 'chef', slot: 'hat', name: 'Chef Hat', price: 70 },
  { id: 'cowboy', slot: 'hat', name: 'Trail Hat', price: 110, unlock: { level: 3 } },
  { id: 'propeller', slot: 'hat', name: 'Propeller Cap', price: 100 },
  { id: 'flowers', slot: 'hat', name: 'Flower Crown', price: 90 },
  { id: 'pirate', slot: 'hat', name: 'Captain Hat', price: 130, unlock: { level: 5 } },
  { id: 'tophat', slot: 'hat', name: 'Top Hat', price: 170, unlock: { level: 6 } },
  { id: 'knight', slot: 'hat', name: 'Knight Helmet', price: 210, unlock: { level: 7 } },
  { id: 'astro', slot: 'hat', name: 'Space Helmet', price: 0, unlock: { badge: 'science-8' }, note: 'Earn it: Science level 8' },
  // face
  { id: 'moustache', slot: 'face', name: 'Curly Moustache', price: 60 },
  { id: 'clownnose', slot: 'face', name: 'Red Nose', price: 40 },
  { id: 'glasses3d', slot: 'face', name: 'Movie Glasses', price: 80 },
  { id: 'heartglasses', slot: 'face', name: 'Heart Glasses', price: 90, unlock: { level: 3 } },
  { id: 'monocle', slot: 'face', name: 'Fancy Monocle', price: 120, unlock: { level: 5 } },
  { id: 'facepaint', slot: 'face', name: 'Star Face Paint', price: 0, unlock: { badge: 'q-500' }, note: 'Earn it: answer 500 questions' },
  // neck
  { id: 'bandana', slot: 'neck', name: 'Explorer Bandana', price: 50 },
  { id: 'bell', slot: 'neck', name: 'Jingle Bell', price: 60 },
  { id: 'lei', slot: 'neck', name: 'Flower Necklace', price: 80 },
  { id: 'tie', slot: 'neck', name: 'Neat Tie', price: 80 },
  { id: 'pearls', slot: 'neck', name: 'Pearl Necklace', price: 140, unlock: { level: 4 } },
  { id: 'beads', slot: 'neck', name: 'Rainbow Beads', price: 0, unlock: { badge: 'streak-14' }, note: 'Earn it: 14-day streak' },
  // back
  { id: 'shell', slot: 'back', name: 'Turtle Shell', price: 120 },
  { id: 'cape2', slot: 'back', name: 'Blue Cape', price: 120, unlock: { level: 3 } },
  { id: 'bflywings', slot: 'back', name: 'Butterfly Wings', price: 200, unlock: { level: 6 } },
  { id: 'jetpack', slot: 'back', name: 'Jetpack', price: 240, unlock: { level: 8 } },
  { id: 'dragonwings', slot: 'back', name: 'Legend Wings', price: 0, unlock: { badge: 'evolved-4' }, note: 'Earn it: evolve to stage 4' },
  // hand
  { id: 'umbrella', slot: 'hand', name: 'Rain Umbrella', price: 90 },
  { id: 'icecream', slot: 'hand', name: 'Ice Cream', price: 60 },
  { id: 'balloon', slot: 'hand', name: 'Party Balloon', price: 50 },
  { id: 'ball', slot: 'hand', name: 'Soccer Ball', price: 60 },
  { id: 'brush', slot: 'hand', name: 'Paintbrush', price: 80 },
  { id: 'magnifier', slot: 'hand', name: 'Magnifier', price: 100, unlock: { level: 3 } },
  { id: 'lantern', slot: 'hand', name: 'Lantern', price: 120, unlock: { level: 4 } },
  { id: 'flag', slot: 'hand', name: 'Victory Flag', price: 0, unlock: { badge: 'level-15' }, note: 'Earn it: reach level 15' },
  // scenes
  { id: 'snow', slot: 'bg', name: 'Snowy Hills', price: 140, unlock: { level: 3 } },
  { id: 'mountain', slot: 'bg', name: 'Mountain Peak', price: 160, unlock: { level: 4 } },
  { id: 'desert', slot: 'bg', name: 'Desert Dunes', price: 150, unlock: { level: 4 } },
  { id: 'jungle', slot: 'bg', name: 'Jungle', price: 180, unlock: { level: 5 } },
  { id: 'city', slot: 'bg', name: 'City Lights', price: 200, unlock: { level: 6 } },
  { id: 'castle', slot: 'bg', name: 'Castle Hill', price: 220, unlock: { level: 7 } },
  { id: 'volcano', slot: 'bg', name: 'Volcano Island', price: 240, unlock: { level: 9 } },
  { id: 'library', slot: 'bg', name: 'Grand Library', price: 0, unlock: { badge: 'reading-8' }, note: 'Earn it: Reading level 8' },
  // auras
  { id: 'bubbles', slot: 'aura', name: 'Bubbles', price: 120 },
  { id: 'leaves', slot: 'aura', name: 'Falling Leaves', price: 140, unlock: { level: 3 } },
  { id: 'snowfall', slot: 'aura', name: 'Snowflakes', price: 160, unlock: { level: 4 } },
  { id: 'orbit', slot: 'aura', name: 'Orbiting Stars', price: 200, unlock: { level: 6 } },
  { id: 'flames', slot: 'aura', name: 'Warm Glow', price: 250, unlock: { level: 8 } },
  { id: 'lightning', slot: 'aura', name: 'Lightning Bolts', price: 0, unlock: { badge: 'math-8' }, note: 'Earn it: Math level 8' },
);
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
