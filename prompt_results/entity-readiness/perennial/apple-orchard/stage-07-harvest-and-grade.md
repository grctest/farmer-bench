# Stage 7 — Harvest and grade

## Scope

Verify `harvestBlock` applies the grade thresholds ≥0.85 US No. 1 / ≥0.7
US No. 2 / else sample with factors 1 / 0.85 / 0.65, mints a
`FRUIT-<fieldId>-<year>` lot, respects the age gate and does not double-harvest
a year, and that `recordBlockYield` keeps the score and advisory flag bounded
to `MAX_BLOCK_YIELD_HISTORY = 4`.

## Design intent (docs)

`lat.md/crops.md` L146–152: blocks harvest into value-bearing fruit lots;
history is bounded annual; refused grades are a settled category.

## Trace

- **Tool:** `harvest_perennial_block` (`registry/perennial-blocks.ts`
  L363–450), domain `field_work`, phase `M/A/E`; closed schema requiring
  `fieldId|field_id`; required alternative in `REQUIRED_TOOL_ARGS`
  (`registry.ts` L610). Prior to the handler, the frost-at-harvest gate
  (`frostHarvestGateForField`) is derived from seed/clock, not caller input
  (L387–407).
- **Engine:** `harvestBlock`
  (`src/farmbench/engine/perennial-blocks.ts` L961–1121):
  - `ALREADY_HARVESTED` when `field.lastPerennialHarvestYearIndex === year`
    (L975–977).
  - `NOT_BEARING` when age < 4 (L978–980) or same-day establishment (L981–986).
  - `ALREADY_HARVESTED` if a non-advisory, non-skipped history row exists for
    this year (L989–996).
  - `DUPLICATE_LOT` if `FRUIT-<fieldId>-<year>` already exists in inventory
    (L997–1000); the tool maps this to `PRECONDITION_FAILED` (registry L438).
  - `qualityFactor = perennialBlockFactor(field, clock, seed)` (L1008);
    `yieldFactor = training yield factor` (L1009–1011);
    `quantityLb = max(1, round(acres × 20_000 × qualityFactor × yieldFactor))`
    (L1012–1021).
  - Grade thresholds: `≥0.85 → 'US No. 1'`, `≥0.7 → 'US No. 2'`, else
    `'sample'`; grade factors `1 / 0.85 / 0.65` (L1022–1034).
  - Lot value = `round(quantityLb × 45 × gradeFactor)` (L1035–1037; provisional
    haircut only for strawberry, L1066–1077 — not apple).
  - Lot shape: `id = FRUIT-<fieldId>-<yearIndex>`, `productId = 'apple'`,
    `quantity` lb, `valueCents`, `grade`, `fruitSaleBasis` instant-sale
    (L1078–1095).
  - `recordBlockYield(state, fieldId, qualityFactor, clock)` writes the real
    (non-advisory) history row (L1038); `backfillSkippedYears` marks missing
    bearing years as skipped (L1040–1064); `lastPerennialHarvestYearIndex` is
    set on the field (L1096–1105).
- **History bound:** `recordBlockYield` (L647–691) appends, slices to
  `MAX_BLOCK_YIELD_HISTORY = 4` (L260), and clamps the stored score to
  `min(1, round(score×100)/100)` (L678). `boundedYieldHistory` (L790–813) and
  `backfillSkippedYears` (L821–848) also trim to 4.
- **Invariants:** `assertCropAnimalCareState`
  (`state/invariants-extra.ts` L582–598) rejects histories longer than 4 or
  scores outside 0..1.

## Evidence matrix

| Claim | Source | Evidence |
|---|---|---|
| Grade thresholds/factors | `perennial-blocks.ts` L1022–1034 | source-verified |
| `FRUIT-<fieldId>-<year>` lot id | L997–1000, L1078–1080 | source-verified |
| Age gate and once-per-year guard | L975–996 | source-verified |
| Yield uses factor × acres × 20,000 × 45 | L1012–1021, L1035–1037 | source-verified |
| `recordBlockYield` bounds to 4 and clamps score | L260, L647–691 | source-verified |
| Advisory flag stored only for advisory calls | L672–681; `record_block_yield` registry L514–527 | source-verified |
| Invariant bound | `invariants-extra.ts` L582–598 | source-verified |
| Lot is instant-sale and grade-labelled | L1078–1095 | source-verified |

## Gate checklist

- Exposed: PASS (`harvest_perennial_block` and `record_block_yield` single
  entries, M/A/E).
- Reachable: PASS (age/care/cash independent; frost gate derived from seed).
- Executed: PASS.
- Effective: PASS — grade and value derive from persisted factor, not labels.
- Observable: PASS — lot fields, grade, quality factor returned in data.
- Settled: PASS — lot added to inventory; harvest-year mark set once.
- Minor: `record_block_yield` schema does not require `yieldScore`
  (FY-APP-03).

## Outcome

**Functional**. No Critical/High finding.

Evidence class: `source-verified`. Runtime: not re-probed.

