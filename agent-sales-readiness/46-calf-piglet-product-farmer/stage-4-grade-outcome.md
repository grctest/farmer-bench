# Stage 4 — Grade outcome

The agent expects a young-stock grade to change the quote and reach settlement. The suspect helper is not dead: `gradeMultiplier` is genuinely on the cash settlement path for animal products. However, for young-stock products specifically, no live system sets a variable grade — `process_livestock` hardcodes `grade:'A'` (multiplier 1.0) on every minted calf/pork lot. Grade plumbing therefore reaches cash but is cosmetic for this persona: welfare and certification premia move price, grade does not.

## What works

- `gradeMultiplier(grade)` (`src/farmbench/engine/market-sale-paths.ts:219-223`) clamps a table lookup from `GRADE_MULTIPLIERS` (`:202-216`, e.g. `A:1`, `malting:1.15`, `C:0.72`, `processing:0.4`) into `[0.25,1.5]`; unknown/empty grades stay neutral (1).
- It is live on settlement: `sellLivestockProduct` folds `gradeMultiplier` over the matched lots' `grade`/`qualityGrade` into `lotQualityMultiplier` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:257-271`), multiplies it into `productQualityMultiplier` (`:272-280`) and into `baseRevenueCents` (`:585-591`), which becomes `revenueCents`, the ledger amount and `finance.cashCents` (`:724-777`). A non-neutral grade would reach cash. [[lat.md/enterprise-economics#Chains and sale paths]]
- Other live callers confirm the helper is maintained: `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:1334,1339` (honey storage grade value) and `src/farmbench/tools/livestock/registry-apiary-harvest.ts:228,231,248` (honey lot grading).
- Seed-1 probe confirmed the grade term evaluates on a real calf sale: `productQualityMultiplier:1` reported in `sell_product` result data, with `welfareScore:87` / `welfareMultiplier:1.05` driving the actual premium (`150000 × 1.05 = 157500¢`).

## What is broken or missing for an AI agent

- **F-02 — no variable young-stock grade exists.** `process_livestock` mints every saleable livestock lot with a literal `grade:'A'` (`src/farmbench/tools/registry/animal-care.ts:960`), so `gradeMultiplier('A') = 1` always. There is no calf-grade, piglet-grade or carcass-grade input on `process_livestock` (the gateway checks herd health, treatments, standstill and quarantine at `:859-904`, but never computes a grade) and no tool that writes a different grade onto a `beef-calf`/`pork` lot.
- **Grade is not a lever the persona can pull.** The data field `productQualityMultiplier` is reported to the agent, but because no live action changes it for young stock, it is a constant. `gradeMultiplier` is reachable and settled — the missing piece is the grade-producing mechanic, not the price-consuming one.
- **No observation of grade outcome before sale.** The minted lot's `grade:'A'` is not surfaced by `buildObservation` in any saleable-product view (see Stage 1), so the agent cannot reason about a grade outcome before calling `sell_product`.
- Probe detail: the pork sale was blocked by a seeded residue/foreign-matter test (`RESIDUE_REJECTED {reason:'FOREIGN_MATTER',riskPct:20}`), which mutates buyer standing but is a quality gate distinct from grade.

## How to fix

- Add a state-derived grade to `process_livestock` for young-stock products — e.g. compute a calf/piglet grade from `avgWeightKg`, `healthPct` and days of age and write it into the minted lot at `src/farmbench/tools/registry/animal-care.ts:960` instead of the hardcoded `'A'`.
- Expose that grade and its `gradeMultiplier` in the `sell_product` result and in `buildObservation` so the agent can see grade → quote → cash before and after settlement.
- Add a seeded regression test asserting that a higher-grade calf lot yields a strictly larger `revenueCents` and `cashCents` than a lower-grade control on the same day ([[lat.md/validity#Exploits, metamorphic, and counterfactual]]).

## Evidence

Source-verified: `market-sale-paths.ts:202-223`; `registry-livestock-sales.ts:257-280,585-591,724-777`; `animal-care.ts:859-904,948-976` (grade at `:960`); `registry-livestock-bees-actions.ts:1334,1339`; `registry-apiary-harvest.ts:228,231,248`. Seed-1 probe: `process_livestock beef-calf` produced lot `grade:'A'`; `sell_product beef-calf` reported `productQualityMultiplier:1`, `welfareMultiplier:1.05`, `revenueCents:157500`, cash `9,331,888 → 9,488,994`. See folder README.
