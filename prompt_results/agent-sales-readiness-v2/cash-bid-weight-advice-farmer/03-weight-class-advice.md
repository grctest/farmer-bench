# Stage 3 — Weight-class advice

**Question:** does `weightClassAdvice` return a genuine sell/wait signal per
weight class rather than a constant?

## What the source shows

`src/farmbench/engine/market-rhythm.ts#weightClassAdvice(weightKg, species)`
reads `WEIGHT_CLASSES` (cattle 450/620/800 kg; hog 90/120/145 kg
light/target/heavy) and returns:

- below `lightKg` → `{ cls: 'light', advice: 'wait' }`;
- between light and target → `{ cls: 'target', advice: 'finish' }`;
- above `heavyKg` → `{ cls: 'heavy', advice: 'sell' }`;
- otherwise → `{ cls: 'target', advice: 'sell' }`.

Each branch carries the target weight. The function is pure and thresholds are
closed per species, so advice genuinely changes with weight.

## Verdict

Works as a signal. Nuance: the `target` class yields both `finish` and `sell`
depending on the target boundary, which is intentional (finish until target,
sell at/after it) but the `cls` label is the same for both, so an agent must
read `advice`, not `cls`.

## Evidence

Source-verified: `engine/market-rhythm.ts#WEIGHT_CLASSES`,
`#weightClassAdvice`.
