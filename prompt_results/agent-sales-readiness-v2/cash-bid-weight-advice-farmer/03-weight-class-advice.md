# 03 — Weight-class advice

## Question

Does `weightClassAdvice` return a genuine sell/wait signal per weight class
rather than a constant?

## Source trace

`src/farmbench/engine/market-rhythm.ts#weightClassAdvice`:

- `WEIGHT_CLASSES` sets cattle `lightKg=450`, `targetKg=COHORT_MARKET_WEIGHT_KG['feedlot']` (650), `heavyKg=800`; hogs `lightKg=90`, `targetKg=COHORT_MARKET_WEIGHT_KG['swine']` (140), `heavyKg=145`.
- `< lightKg` → `{cls:'light', advice:'wait'}`.
- `< targetKg` → `{cls:'target', advice:'finish'}`.
- `> heavyKg` → `{cls:'heavy', advice:'sell'}`.
- otherwise (`targetKg..heavyKg`) → `{cls:'target', advice:'sell'}`.

Live caller: `manage_markets action=weight`
(`src/farmbench/tools/registry/market-rhythm.ts:284`) only. The herd path reads
persisted `herd.avgWeightKg`, the species-only path takes caller `weightKg`.
`marketRhythmSpecies` maps `cattle/feedlot/beef_cow_calf/dairy_cow` to cattle
and `hog/swine/pig` to hog.

## Fixed-seed probes (`--seed 1`)

Species-only (caller weight) — cattle:

| weightKg | cls | advice | targetKg |
|---|---|---|---|
| 400 | light | wait | 650 |
| 500 | target | finish | 650 |
| 700 | target | sell | 650 |
| 900 | heavy | sell | 650 |

Hogs: 80 → wait, 110 → finish, 150 → sell (target 140).
Errors: `species: 'sheep'` → `VALIDATION_ERROR`; cattle without `weightKg` →
`VALIDATION_ERROR` ("weightKg is required when no herd is selected").

Herd-bound path at seed 1:

- The default opening farm has one `layer` flock (`H-001`); calling
  `action=weight herdId=H-001` returns `VALIDATION_ERROR`
  ("weight advice supports cattle and hog herds only").
- Injecting a `feedlot` herd at 700 kg / 10 head returns:
  `marketingClass:'cattle'`, `species:'cattle'`, `saleSpeciesId:'feedlot'`,
  `weightSource:'herd-state'`, `cls:'target'`, `advice:'sell'`,
  `recommendation:{headCount:10, limitPriceCentsPerHead:259280,
  grossProceedsCents:2592800}`,
  `enablingTool:'send_to_processing'`, with `outlets` for
  `send_to_processing`, `cull_livestock`, and `manage_livestock`.
- Executing the advertised outlet `send_to_processing
  {herdId:'H-BEEF-1', headCount:10}` returns `payoutCents:1464040`,
  `processorStanding 50 → 52`, and removes the herd.

## Assessment

**Works mechanically.** The advice is a genuine state-dependent class, not a
constant, and it is reachable through the dispatcher. Findings:

- The `recommendation.grossProceedsCents` uses the **cull quote**
  ($2,592.80/head) while the primary `enablingTool` is `send_to_processing`,
  which actually pays $1,464.04/head for this herd — a ~77% gap. This can
  mislead an agent choosing the primary outlet.
- The species-only path accepts an arbitrary caller `weightKg`, so an agent can
  create a synthetic "sell" signal with no herd on the farm. It is labelled
  `weightSource:'caller-weight'`, but there is no `grounded:false` flag or
  restriction.
- The herd-bound path works only after a cattle/hog herd exists; the default
  farm has only layers.

Evidence classes: `source-verified`, `runtime-probed`, `test-verified`
(`market-rhythm.test.ts`: "weight classes give coherent advice",
"sell advice publishes a quantity, limit and gross-proceeds recommendation",
"herd-bound weight advice uses persisted species and weight").

## Fix

- Make `recommendation` outlet-specific (publish `cullQuote` and
  `processingQuote` separately) or align `enablingTool` with the quote used.
- Require `herdId` for `advice:'sell'`, or label species-only advice
  `grounded:false` and omit the recommendation/outlet block.
- Include the herd's current weight advice in the livestock observation slice
  so a livestock agent sees it without extra probing.
