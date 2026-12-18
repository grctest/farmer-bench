# Stage 7 — Harvest and grade

**Verdict: not reachable in 365 days; mechanics fully implemented for multi-year.**
Evidence class: `source-verified` plus source-derived.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `harvest_perennial_block` registered once, phase `M/A/E`, required field-id alternative. |
| Reachable | Pass (guarded) | Reaches the handler but returns `NOT_BEARING` for a peach block in a one-year run (stage 5). |
| Executed | Pass | `harvestBlock` validates all guards before minting a lot; owner-hour gate 3 h. |
| Effective | Pass | Grade thresholds/factors change lot value; yield factor and training factor change quantity. |
| Observable | Pass | Result discloses lot id, quantity, value, grade, quality factor, sale redirect. |
| Settled | Pass (multi-year) | One `FRUIT-<fieldId>-<year>` lot minted; no double harvest; ledger posts at sale, not harvest. |
| Repeatable | Pass | Field-level `lastPerennialHarvestYearIndex` guard survives removal/re-establishment. |

## Complete trace

- **Tool:** `harvest_perennial_block` (`tools/registry/perennial-blocks.ts:358–421`);
  passes seed to `harvestBlock`; maps `DUPLICATE_LOT` → `PRECONDITION_FAILED` with
  `reason: 'DUPLICATE_LOT'`; charges owner hours 3 on success.
- **Engine:** `harvestBlock` (`engine/perennial-blocks.ts:962–1118`):
  - Guards: unknown field, no block, unknown product, `lastPerennialHarvestYearIndex ===
    yearIndex` → `ALREADY_HARVESTED`, age < bearing → `NOT_BEARING`, same-day
    establishment guard, real yield record for the year → `ALREADY_HARVESTED`, duplicate
    lot id → `DUPLICATE_LOT` (968–1003).
  - `qualityFactor = perennialBlockFactor(field, clock, seed)` (1004);
    `yieldFactor = TRAINING_SYSTEM_FACTORS[trainingSystem].yieldFactor` (1005–1007).
  - `quantityLb = max(1, round(acres × yieldLbPerAcreAtBearing × qualityFactor ×
    yieldFactor))` (1008–1016). Peach: 15,000 lb/ac base.
  - Grade (1017–1024): `qualityFactor ≥ 0.85 → 'US No. 1'` (factor 1);
    `≥ 0.7 → 'US No. 2'` (0.85); else `'sample'` (0.65).
  - `unhaircutValueCents = round(quantityLb × priceCentsPerLb × gradeFactor)` (1025–1027);
    peach price 50¢/lb. Provisional strawberry receives the published haircut; peach does
    not (1054–1063).
  - Lot minted with `id = FRUIT-<fieldId>-<yearIndex>`, `productId = block.cropId`,
    `unit: 'lb'`, `valueCents`, `grade`, `fruitSaleBasis: FRUIT_INSTANT_SALE_BASIS`
    (1064–1080).
  - `recordBlockYield(state, fieldId, qualityFactor, clock)` stores the score with a ≤1
    clamp and bounded history (1028, 648–688); skipped bearing years are backfilled
    (1029–1053).
  - Sets `lastPerennialHarvestYearIndex` on the field (1081–1088) and appends the lot
    (1092–1094).
- **No double harvest:** field-level stamp plus block history check; a re-established
  block on the same field in the same year is refused at establishment
  (`establishBlock:418–423`).
- **Settlement:** harvest itself posts no cash; the lot is priced at sale (stage 8).
- **Observation:** `saleRedirect: ['sell_perennial_fruit']` (1106); harvest alert
  `perennial:harvest:<fieldId>` with enabling tool `harvest_perennial_block`
  (`perennial-blocks.ts:1761–1782`).
- **Invariants:** lot unit `lb` is non-bushel; `bushelOnlyLotBlock` refuses it at grain
  outlets; block history bounded.
- **Evidence class:** all mechanics source-verified; the in-run impossibility is
  source-derived from the 3-year gate and 1-year horizon. No runtime probe.
