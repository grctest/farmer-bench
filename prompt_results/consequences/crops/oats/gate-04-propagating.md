# Gate 4 — Propagating (oats)

**Gate requirement:** failure reaches neighbours, companion and rotation crops,
shared capacity, bins, feed buyers and liabilities through real callers.

Identity: default audit identity. Runtime not re-probed.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `plant_intercrop`, `manage_storage`, `sell_spot`, `settle_elevator`, `get_field_status` |
| Registration and availability predicate | As Gate 1; `get_field_status` phase `*` `[source-verified]` |
| Handler | Planting/rotation helpers; storage transfer; sale settlement `[source-verified]` |
| Engine mutation | Field history row, weed seedbank, `coStoredMateRiskIndexes`, buyer standing/delivery misses, obligations `[source-verified]` |
| Scheduler/Night caller | Market Night co-storage stamp and loss; finance Night obligations `[source-verified: src/farmbench/engine/market-system.ts:748-775;
  lat.md/finance-night.md]` |
| Persisted state | `fieldHistory` (4 seasons), `weedSeedbank`, `infectionPressure` (no oats writer), bin mate indexes, `buyerStanding`, scheduled/obligations `[source-verified]` |
| Observation/alert | Weed seedbank alert (`weedManagementAlerts`), co-storage and storage risk readouts, buyer standing rows (Gate 6) |
| Recovery action | Rotation, cleaning, isolation, sale (Gate 7) |
| Buyer/disposal gate | Severe moisture; buyer suspension block `[source-verified: src/farmbench/engine/elevator.ts#assertLotSaleable;
  src/farmbench/engine/buyer-standing.ts#buyerStandingBlock]` |
| Ledger/NAV settlement | Shared loss postings and sale cash; liabilities in NAV `[source-verified]` |
| Evidence class | source-verified |

## Spread paths that exist

- **Rotation / following crop.** Oats belongs to host group
  `sorghum_small_grain` with winter wheat, spring wheat, barley, sorghum and
  rye. `rotationPathogenPressure` counts recent host-group rows, and the live
  `refinedRotationQualityFactor` applies `1 − 0.08 × pressure` to the next
  crop's quality; `perennial-blocks` calls the same pressure for orchard
  replant `[source-verified: src/farmbench/engine/crop-quality.ts:1655-1695,
  :1722-1749; src/farmbench/engine/perennial-blocks.ts:826;
  src/farmbench/tools/registry/observability.ts:689-691]`.
- **Weed seedbank.** `advanceWeedSeedbank` persists escapes and
  `soilMemoryYieldFactor` prices them into the next crop's yield
  `[source-verified: src/farmbench/engine/soil.ts#advanceWeedSeedbank;
  src/farmbench/engine/yield.ts:364-386; src/farmbench/engine/agronomy.ts:1571]`.
- **Shared bins.** A warm wet oats lot heats its mates: the Night pass writes
  mate risk indexes, and the sale-grade gate adds a capped 25-point share of
  the wettest mate's index to every resident lot
  `[source-verified: src/farmbench/engine/drying.ts:1464-1472, :1481-1552,
  :1607-1659; src/farmbench/engine/market-system.ts:755]`.
- **Shared machines and crew.** Work-order capacity is farm-wide; a sprayer
  carries resistance between fields only when it is shared and uncleaned, not
  by adjacency `[source-verified: lat.md/crops.md:110
  (src/farmbench/engine/application-constraints.ts#crossFieldResistanceUplift)]`.
- **Companion.** An `oats_nurse` companion applies a 0.9 competition factor to
  the main crop for the first 60 days and returns 20 kg/ha N at termination
  `[source-verified: src/farmbench/engine/intercropping.ts:62-68, :493-507,
  :427-475]`.
- **Liabilities.** Uncovered storage losses post to `losses` against
  `inventory`; unpaid obligations persist into NAV
  `[source-verified: src/farmbench/engine/market-system.ts:756-775;
  lat.md/finance-night.md]`.

## Spread paths that do not exist for oats

- **Disease to neighbours / next crop.** Oats has no `PEST_PROFILES` entry, so
  `infectionPressure` is always 0 for an oats stand, no `settledPestProfileId`
  exists, and no disease loss can be booked or carried (F1)
  `[source-verified: src/farmbench/engine/pests.ts:339-559;
  src/farmbench/engine/crop-zones.ts:1915-1946]`.
- **Unharvested-stand carry-over.** The pumpkin/dry-bean-only marker table has
  no oats row, so an unharvested oats stand does not price successor fitness
  (F6) `[source-verified: src/farmbench/engine/field-history.ts:689-777]`.
  Rotation pressure still counts the history row, so the loss is partial, not
  total.

## Verdict

**Partial.** Oats failures propagate through rotation pressure, weed seedbank,
co-storage, shared capacity and liabilities, all through live callers. The
disease/neighbour path and the unharvested-stand carry-over pricing are missing
for oats (F1, F6).
