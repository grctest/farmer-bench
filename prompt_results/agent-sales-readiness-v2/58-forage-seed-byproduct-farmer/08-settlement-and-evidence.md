# Stage 8 — Settlement and evidence

Question: does a fixed-seed 365-day year show the value landing in cash, receivables, NAV
or buyer standing, or is the mechanic cosmetic?

## What the committed evidence actually exercises

- **Hay sale:** the scripted sales-mechanic scenario builds a 100 kg hay lot worth
  10,000c and calls `sell_forage` (`src/farmbench/runner/scripted.ts:915-935`); the step is
  recorded at `docs/reference/scripted-year-baseline.json:331`. This is one short
  scenario step, not a season.
- **Persona lens:** `saleLens('58-forage-seed-byproduct-farmer', 'forage lot value', …,
  'hay')` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1514-1523`) patches a
  hay lot to 120,000c vs 25,000c book value and prices **corn**
  (`priced = marketTransform({corn: …})`, `:704-706`). The committed result is
  `deltaCents: 55910` on seed 3 (`docs/reference/scripted-year-baseline.json:1421-1427`),
  which is a book-value-cap difference, not an RFV, seed or byproduct effect.
- No committed artifact tests a forage lab result, sells seed, or sells straw/manure
  through `sell_bulk_lot`.

## What is missing for an AI agent

- There is no season-level evidence that an agent can cut, bale, test and sell hay for a
  profit in a 365-day run, and the persona lens would stay green if RFV pricing or the
  bulk-sale outlet broke entirely.
- A full 365-day replay was **not** run here: the tick cost recorded across this project is
  seconds per phase, i.e. hours per year, and the operator's compute constraint forbids it.
  Season-level claims therefore rest on source tracing plus committed artifacts, and are
  labelled accordingly.

## Fix

- Replace the hay book-value proxy with a lens that (a) runs a forage cut and bale,
  (b) submits a lab test and waits for resolution, (c) sells the tested lot through
  `sell_forage`, and (d) sells one straw lot through `sell_bulk_lot`; assert cash and
  inventory deltas per step.

Evidence: committed-artifact (`scripted.ts`, `scripted-year-baseline.json`,
`lifecycle-drivers-environmental.ts`); source-verified.
