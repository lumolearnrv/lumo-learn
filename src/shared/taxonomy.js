// Single source of truth for dimensions and skills. Used by the app, the bank
// builder, the validator and the item-authoring briefs.
// Difficulty scale (1-10): 1-3 = below grade 4, 4-6 = grade 4 on-level,
// 7-8 = grade 5 / stretch, 9-10 = advanced (ALP-level challenge).

export const DIMENSIONS = {
  math:      { id: 'math',      label: 'Math',      short: 'Math',      color: '#3b82f6', icon: '➗' },
  reading:   { id: 'reading',   label: 'Reading',   short: 'Reading',   color: '#10b981', icon: '📖' },
  science:   { id: 'science',   label: 'Science',   short: 'Science',   color: '#f59e0b', icon: '🔬' },
  reasoning: { id: 'reasoning', label: 'Reasoning', short: 'Reasoning', color: '#8b5cf6', icon: '🧩' },
};
export const DIM_IDS = Object.keys(DIMENSIONS);

// skill id -> { dim, label, std (public standard it maps to) }
export const SKILLS = {
  // ---- MATH (CT Core Standards for Mathematics, grades 4-5) ----
  'math.place-value':     { dim: 'math', label: 'Place value & rounding',        std: 'CCSS 4.NBT.A' },
  'math.add-sub':         { dim: 'math', label: 'Multi-digit add & subtract',     std: 'CCSS 4.NBT.B.4' },
  'math.multiply':        { dim: 'math', label: 'Multi-digit multiplication',     std: 'CCSS 4.NBT.B.5' },
  'math.divide':          { dim: 'math', label: 'Division & remainders',          std: 'CCSS 4.NBT.B.6' },
  'math.factors':         { dim: 'math', label: 'Factors, multiples & primes',    std: 'CCSS 4.OA.B.4' },
  'math.fraction-equiv':  { dim: 'math', label: 'Equivalent fractions & compare', std: 'CCSS 4.NF.A' },
  'math.fraction-ops':    { dim: 'math', label: 'Fraction operations',            std: 'CCSS 4.NF.B / 5.NF.A' },
  'math.decimals':        { dim: 'math', label: 'Decimals',                       std: 'CCSS 4.NF.C / 5.NBT.B' },
  'math.measurement':     { dim: 'math', label: 'Measurement & time & money',     std: 'CCSS 4.MD.A' },
  'math.geometry':        { dim: 'math', label: 'Geometry, area, perimeter, angles', std: 'CCSS 4.G / 4.MD.C' },
  'math.patterns':        { dim: 'math', label: 'Patterns & expressions',         std: 'CCSS 4.OA.C / 5.OA' },
  'math.word-problems':   { dim: 'math', label: 'Multi-step word problems',       std: 'CCSS 4.OA.A' },
  'math.data':            { dim: 'math', label: 'Data, graphs & logic',           std: 'CCSS 4.MD.B' },

  // ---- READING / ELA (CT Core Standards for ELA, grades 4-5) ----
  'reading.main-idea':    { dim: 'reading', label: 'Main idea & summary',          std: 'CCSS RI.4.2' },
  'reading.details':      { dim: 'reading', label: 'Details & evidence',           std: 'CCSS RI.4.1' },
  'reading.inference':    { dim: 'reading', label: 'Making inferences',            std: 'CCSS RL.4.1' },
  'reading.vocab-context':{ dim: 'reading', label: 'Vocabulary in context',        std: 'CCSS L.4.4' },
  'reading.word-parts':   { dim: 'reading', label: 'Prefixes, suffixes & roots',   std: 'CCSS L.4.4.b-c' },
  'reading.figurative':   { dim: 'reading', label: 'Figurative language',          std: 'CCSS L.4.5' },
  'reading.structure':    { dim: 'reading', label: 'Text structure & features',    std: 'CCSS RI.4.5' },
  'reading.theme':        { dim: 'reading', label: 'Theme & character',            std: 'CCSS RL.4.2-3' },
  'reading.pov':          { dim: 'reading', label: "Author's purpose & point of view", std: 'CCSS RI.4.6 / RL.4.6' },
  'reading.grammar':      { dim: 'reading', label: 'Grammar & conventions',        std: 'CCSS L.4.1-2' },

  // ---- SCIENCE (NGSS grades 4-5) ----
  'science.energy':       { dim: 'science', label: 'Energy, motion & forces',      std: 'NGSS 4-PS3 / 3-PS2' },
  'science.waves':        { dim: 'science', label: 'Waves, light & sound',         std: 'NGSS 4-PS4' },
  'science.structure':    { dim: 'science', label: 'Structure & function in living things', std: 'NGSS 4-LS1' },
  'science.earth-process':{ dim: 'science', label: 'Rocks, erosion & fossils',     std: 'NGSS 4-ESS1 / 4-ESS2' },
  'science.weather':      { dim: 'science', label: 'Weather, climate & hazards',   std: 'NGSS 3-ESS2 / 4-ESS3' },
  'science.ecosystems':   { dim: 'science', label: 'Ecosystems & food webs',       std: 'NGSS 5-LS2' },
  'science.matter':       { dim: 'science', label: 'Matter & mixtures',            std: 'NGSS 5-PS1' },
  'science.space':        { dim: 'science', label: 'Space, Earth & Moon',          std: 'NGSS 5-ESS1' },
  'science.life-cycles':  { dim: 'science', label: 'Life cycles & heredity',       std: 'NGSS 3-LS1 / 3-LS3' },
  'science.method':       { dim: 'science', label: 'Experiments & scientific method', std: 'NGSS Practices 3-5' },

  // ---- REASONING (CogAT-style reasoning formats; original items) ----
  'reasoning.v-analogy':  { dim: 'reasoning', label: 'Verbal analogies',           std: 'CogAT-style: Verbal Analogies' },
  'reasoning.v-classify': { dim: 'reasoning', label: 'Verbal classification',      std: 'CogAT-style: Verbal Classification' },
  'reasoning.v-sentence': { dim: 'reasoning', label: 'Sentence completion',        std: 'CogAT-style: Sentence Completion' },
  'reasoning.q-series':   { dim: 'reasoning', label: 'Number series',              std: 'CogAT-style: Number Series' },
  'reasoning.q-analogy':  { dim: 'reasoning', label: 'Number analogies',           std: 'CogAT-style: Number Analogies' },
  'reasoning.q-relations':{ dim: 'reasoning', label: 'Number puzzles & relations', std: 'CogAT-style: Number Puzzles' },
  'reasoning.n-matrix':   { dim: 'reasoning', label: 'Figure matrices',            std: 'CogAT-style: Figure Matrices' },
  'reasoning.n-sequence': { dim: 'reasoning', label: 'Figure sequences',           std: 'CogAT-style: Figure Series' },
};
export const SKILL_IDS = Object.keys(SKILLS);

export const skillsOf = (dim) => SKILL_IDS.filter((s) => SKILLS[s].dim === dim);
export const dimOfSkill = (skill) => SKILLS[skill]?.dim;
