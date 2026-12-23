# Item authoring brief, GRADE 3 edition (read this fully before writing any items)

This is the grade-3 version of the authoring brief. The app supports two grade levels; grade-4 items already
exist. You are writing the grade-3 bank. Everything below applies, with these grade-3 specifics.

## Grade 3 content guide (what a typical Connecticut 3rd grader has and has not learned)
- Math (CCSS grade 3): place value to 1,000 and rounding to nearest 10/100; add/subtract within 1,000; multiply and
  divide within 100 (facts, 1-digit x multiples of 10); fractions as numbers, unit fractions, equivalent fractions on
  a number line (denominators 2, 3, 4, 6, 8), comparing fractions with the same numerator or denominator; time to the
  minute and elapsed time in minutes; liquid volume (L, mL) and mass (g, kg); area by tiling and as length x width;
  perimeter; shapes and their attributes; picture and bar graphs with scales, line plots to 1/2 and 1/4 inch; two-step
  word problems with the four operations; patterns in addition/multiplication tables; money in dollars and cents.
  NOT yet learned: multi-digit multiplication, long division, decimals beyond money, fraction addition with unlike
  denominators, angles measured in degrees, order of operations with parentheses beyond the simplest.
- Reading/ELA (CCSS grade 3): passages of 60-200 words (up to ~250 at the hardest), simple and compound sentences,
  grade 2-3 vocabulary with some grade 4 stretch words; main idea and key details; who/what/where/why/how questions;
  character feelings, motives and traits; simple theme/lesson (fables, folktales); literal vs nonliteral language
  (similes, metaphors, idioms); common prefixes (un-, re-, pre-, dis-) and suffixes (-ful, -less, -able, -ly);
  root words; text features (headings, captions, glossary, bold words); fact vs opinion; compare two texts on one topic;
  grammar: nouns, verbs, adjectives, adverbs, pronouns, plurals, past/present/future tense, commas in dates/lists,
  apostrophes, capitalization, simple vs compound sentences, subject-verb agreement.
- Science (NGSS grade 3): forces and motion (balanced/unbalanced forces, pushes and pulls, magnets, patterns of motion);
  life cycles of plants and animals; inherited traits and variation; habitats, how organisms depend on their environment,
  adaptations and survival, group behavior; fossils; weather patterns, seasons and climate; weather hazards and
  prevention; fair tests, measurements, variables, simple data tables. Light, sound and waves are only basic
  (shadows, vibrations make sound). Energy transfer, food-web math, mixtures calculations and space systems are
  mostly later, so keep those skills very basic and concrete (states of matter, what plants need, sun/moon/shadows).
- Reasoning (CogAT-style for grade 3): easier word relations, categories with familiar words, simple number
  relationships; shorter stems; concrete everyday contexts.
- Skills are named for grade 4 in the taxonomy; at grade 3, use the closest grade-3 content for that skill.
- Reading level of stems and choices: short sentences, familiar words; avoid idioms in math/science stems.


You are writing original practice questions for a **3rd grader (age 8-9)** preparing for the
Greenwich, CT **Advanced Learning Program (ALP)**. The app is a private, non-commercial family
learning app. Questions must be **entirely original**. Do NOT reproduce or closely paraphrase any
real CogAT, NWEA MAP, or other published test item. Write in the *style and skill* of such tests,
aligned to public standards (CT Core Standards for Math/ELA, NGSS for science), never copy.

## Output file

Write ONE JSON file (path given in your assignment) with this shape:

```json
{
  "passages": { "r-a-001": { "title": "The Beaver's Dam", "text": "..." } },
  "items": [
    {
      "id": "reading-a-0001",
      "skill": "reading.main-idea",
      "diff": 5,
      "stem": "Which sentence best states the main idea of the passage?",
      "choices": ["...", "...", "...", "..."],
      "answer": 2,
      "rationale": "Why the correct answer is right, in 1-3 kid-friendly sentences that TEACH the skill.",
      "notes": ["Why choice 0 is wrong (name the misconception).", "Why choice 1 is wrong.", "", "Why choice 3 is wrong."],
      "passage": "r-a-001",
      "time": 45,
      "tags": ["informational"]
    }
  ]
}
```

Rules for every item:
1. `id` unique, format `<file-stem>-NNNN` (4-digit counter starting at 0001). File stems for grade 3 always start with `g3-`, e.g. `g3-reading-a-0001`.
2. `skill` must be a key in `src/shared/taxonomy.js` (use only the skills in your assignment).
3. `diff` is 1-10, **relative to grade 3**: 1-3 below grade 3 (grade 2 / early grade 3), 4-6 on grade 3 level,
   7-8 grade 4 / stretch, 9-10 truly challenging for a gifted 3rd grader. Spread difficulties across the range your assignment gives.
   The app is adaptive, so a WIDE spread with at least 8 items at every difficulty level is important.
4. Exactly 4 `choices`, plain strings, all distinct. NEVER "all of the above"/"none of the above".
5. `answer` = index (0-3) of the correct choice. **Vary the position evenly** (about 25% each).
   Do not make the correct choice systematically the longest or most detailed one.
6. `rationale` teaches. It says WHY the answer is right and states the rule/strategy a child can
   reuse. Not just "B is correct".
7. `notes` has 4 entries aligned with `choices`. For each WRONG choice, one sentence naming the
   specific mistake or misconception that makes it tempting and why it fails. Use "" for the
   correct choice. Distractors must be plausible, never silly.
8. Exactly ONE defensible correct answer. Re-read each item as a skeptical adult. If a thoughtful
   child could argue for a second choice, rewrite it. Facts must be true. Math must be correct.
   Compute every arithmetic answer carefully and double check it.
9. Language: clear, age-appropriate, no brand names, no violence, no politics or religion, no
   real living people. Inclusive, varied names and settings. US spelling. No ableist or
   stereotyped content.
10. Passage-based items: put the passage in `passages` and reference it with `passage`. One passage
    typically supports 3-5 items covering different skills/difficulties. A passage must be
    self-contained and 80-250 words (more for harder levels: up to ~350). The stem must NOT
    restate the whole passage. Write fresh passages (fiction, informational, poetry occasionally),
    not copied from existing texts.
11. No images exist in this bank file. Describe any needed figure in words or a small text table
    (plain text only). Do not use markdown, HTML or LaTeX. Write fractions as 3/4, exponents as
    words or ×. Use "×" and "÷" characters, "°" for degrees.
12. `time` is the expected seconds for a strong 3rd grader (15-90). `tags` optional.

## Quality bar (non-negotiable)

- Write real, careful content. Do not generate items by mechanical repetition with swapped
  numbers/nouns; every item should feel hand-written. (Math *computation* drills are generated by
  code elsewhere; you write conceptual and reasoning items.)
- After writing, run the validator and fix every error:
  `node scripts/validate-bank.mjs <your file>`
  It must end with 0 errors. Also fix answer-position skew warnings.
- Then self-audit: re-solve at least 20 random items from scratch, without looking at your answer
  key, and confirm they match. Fix any mismatch.
- Build the file incrementally if it is large (e.g. write it in several passes of ~30-40 items
  merged into the one JSON file) so nothing gets truncated. The final file must be valid JSON.
- Do not edit any file other than your assigned output file.

When finished, reply with: the file path, item counts by skill and by difficulty band, and any
items you were unsure about (list ids).
