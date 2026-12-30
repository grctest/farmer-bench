# Stage 7 — Harvest and grade

## Scope

Verify `harvestBlock` applies the grade thresholds ≥0.85 US No. 1 / ≥0.7
US No. 2 / else sample with factors 1 / 0.85 / 0.65, mints a
`FRUIT-<fieldId>-<year>` lot, respects the age gate and does not double-harvest
a year. Check the score and `advisory` flag stored by `recordBlockYield` are
bounded to `MAX_BLOCK_YIELD_HISTORY = 4`.

## Design intent (docs)

`lat.md/crops.md` L146–150: `harvestBlock` harvests into a value-bearing fruit
lot, rejects same-day harvest, and records bounded annual yield history;
refused fruit clear only through paid disposal.

## Trace

- **Tool surface:** `harvest_perennial_block` (order 150.5, phase `M/A/E`),
  registry `perennial-blocks.ts` L361–448. `record_block_yield` (order 150.6)
  L469–531.
- **Handler:** frost gate then `harvestBlock`; `DUPLICATE_LOT` is remapped to
  `PRECONDITION_FAILED` with reason (registry L436–446).
- **Grade computation (`harvestBlock` L961–1118):**
  - `qualityFactor = perennialBlockFactor(field, clock, seed)` (L1003);
  - `yieldFactor = TRAINING_SYSTEM_FACTORS[trainingSystem].yieldFactor`
    (L1004–1005);
  - `quantityLb = max(1, round(acres × 14,000 × qualityFactor × yieldFactor))`
    (L1006–1015);
  - grade: `qualityFactor >= 0.85 ? 'US No. 1' : qualityFactor >= 0.7 ?
    'US No. 2' : 'sample'` (L1017–1022);
  - grade factor 1 / 0.85 / 0.65 (L1023–1024);
  - `unhaircutValueCents = round(quantityLb × priceCentsPerLb × gradeFactor)`
    (L1025–1027);
  - provisional haircut 50% for strawberry → `valueCents` (L1053–1061).
- **Lot id and uniqueness:** `FRUIT-<fieldId>-<yearIndex>` (L1000); duplicate id
  → `DUPLICATE_LOT` (L1001–1003).
- **Once-per-year:** `lastPerennialHarvestYearIndex === yearIndex` →
  `ALREADY_HARVESTED` (L973–978); yield-history real record guard L989–998.
- **History:** `recordBlockYield` (L647–693) adds `{year, score: min(1,
  round(score×100)/100)}`, slices to `MAX_BLOCK_YIELD_HISTORY = 4` (L260); a
  second record of the same kind for the year is ignored; advisory default
  false in harvest, true for the `record_block_yield` tool.
- **Skip backfill:** `backfillSkippedYears` marks missing prior bearing years
  skipped (L931–959, invoked L1029–1050).
- **Persisted state / invariants:** `yieldHistory` bounded 4 and score 0..1
  checked in `invariants-extra.ts` L594–597; `lastPerennialHarvestYearIndex`
  persisted on field.
- **Observation / alerts:** `perennialBlockView` exposes `bearing`,
  `nextHarvestYearIndex`, `ageYears`; `perennial:harvest:<fieldId>` alert
  after `thinEndDay` if no real harvest record (L1994–2007);
  `get_perennial_status` reports `yearsToBearing`/payback.
- **Ledger / NAV:** harvest posts no cash; the new lot enters `state.inventory`
  and counts at `valueCents` in NAV (`scoring.ts` inventory sum, L850–861).

## Evidence matrix

| Claim | Source | Evidence |
|---|---|---|
| Grade thresholds 0.85 / 0.7 / sample | L1017–1022 | source-verified |
| Grade factors 1 / 0.85 / 0.65 | L1023–1024 | source-verified |
| `FRUIT-<fieldId>-<year>` lot minted | L1000, L1063–1086 | source-verified |
| Age gate / same-day gate / double-harvest guards | L973–1002 | source-verified |
| Provisional 50% haircut for strawberry | L1053–1061 | source-verified |
| History bounded to 4; advisory flag separate | L260, L647–693 | source-verified |
| Backfilled skipped years | L931–959, L1029–1050 | source-verified |
| Invariants bound score 0..1 and length ≤4 | `invariants-extra.ts` L594–597 | source-verified |
| Refused grade lot keeps positive NAV | `scoring.ts` L803–821 | source-verified → F-01 |

## Gate checklist

- Exposed: PASS.
- Reachable: PASS (bearing block).
- Executed: PASS — lot + history mutation.
- Effective: PARTIAL — grade/quality/value work; refused `sample` lot remains
  at positive NAV with no direct disposal tool (F-01).
- Observable: PASS — harvest alert + view fields.
- Settled/durable: PARTIAL — lot is not haircut out of NAV when refused.

## Outcome

**Partially functional.** Finding F-01 (refused-grade lot carries positive NAV;
no direct disposal tool). Evidence class: `source-verified`. Runtime: not
re-probed.

