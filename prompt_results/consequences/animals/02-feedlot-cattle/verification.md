# Verification - feedlot cattle

## Method

Source review only. No runtime probe was authorized, so **no dispatcher calls, seeds or state hashes are recorded**. Each row is an assertion an authorized probe should make and the symbol that makes it true.

## Source-derived checks

| # | Check | Expected assertion | Authority |
|---|---|---|---|
| 1 | Purchase | `buy_livestock speciesId=feedlot head=6` -> new `herd.id`, purchase weight seeded, starter reserves, one `purchase` row, cash reduced by herd + starter feed | `registry-livestock-sales.ts#buyLivestock` |
| 2 | Species cap | Buying past 60 head returns `HOUSING_CAP_EXCEEDED`, state unchanged | `registry-livestock-sales.ts:1926-1938` |
| 3 | Not breedable | `manage_livestock action=breed` on feedlot returns `FEEDLOT_NOT_BREEDABLE` | `livestock-breeding.ts:49`, `registry-livestock-husbandry.ts:229-243` |
| 4 | Ration completeness | Incomplete mix -> `PRECONDITION_FAILED` with `RATION_INCOMPLETE` unless `allowIncompleteRation` | `registry-livestock.ts:640-675` |
| 5 | Switch penalty | Changing ration starts a 0.6 health/day penalty for `RATION_TRANSITION_DAYS` | `livestock-ration.ts#rationSwitchPenalty`, `livestock-husbandry.ts:373-380` |
| 6 | Bunk crowding | `bunkCmPerHead` below the species rule -> gain and yield multipliers below 1 and a notice | `livestock-ration.ts#assessBunkSpace`, `livestock-husbandry.ts:519-531` |
| 7 | Frozen water | Unheated trough below 0 C -> frozen fraction > 0, `waterSufficiency < 1`, `WATER_AVAILABILITY_LOW` | `livestock-reserves.ts#waterFreezeFraction`, `livestock-tick-helpers.ts:169-231` |
| 8 | Density | Pen above 85% of cap -> `overstock > 0`, welfare `overstocked`, mortality uplift | `livestock-tick.ts:1094-1100,1305-1324`, `housing-grazing.ts#overstockingMortalityUplift` |
| 9 | BRD quarantine | New infection -> `disease.quarantined = true`; every outlet returns `QUARANTINE_BLOCK` | `livestock-disease.ts:341-357`, `livestock-sale-gate.ts:536-545` |
| 10 | Treatment withdrawal | Treated lot refused until `startedTick + withdrawalTicks` | `livestock-health.ts#withdrawalTicksRemaining` |
| 11 | Slot ledger | Two bookings of the same processor/day: second is refused by capacity, not overwritten | `livestock-processing.ts#processorSlotLedgerKey`, `#withProcessorSlotBooking`, `markets.ts:1556,1928` |
| 12 | Grade from state | Caller `grade` is ignored; carcass grade derives from weight share, ration, health, disease | `livestock-processing.ts#beefCarcassGrade`, `markets.ts:1637-1665` |
| 13 | Late load | Batch past the market window gets the 5% late-sale discount | `livestock-processing.ts#applyLateSaleDiscountCents` |
| 14 | Receivable once | Processing payment posts `cash`/`receivables` once and deletes the row | `market-system.ts#settleProcessingItems` |
| 15 | Disposal once | Night re-run posts no second disposal charge | `livestock-husbandry.ts:1684-1701` |
| 16 | Replay determinism | Same seed and action log -> identical state | `core/rng.ts#uniform`, `livestock-cohorts.ts#headDraw` |

## Replay and year-boundary assertions

- Replay: every livestock draw is seed/stream/day/phase-addressed; per-head inputs sort by id (`headDraw`). Source-verified, not executed.
- Year boundary: `advancePhase` only moves the clock; disease/withdrawal/quarantine/pen/lot/slot state carries (Gate 5). A replacement herd id migrates outstanding stamps (`migrateHerdHealthStamps`).

## Explicit non-re-probed statements

- No `farmbench run`, dispatcher probe, test, lint, typecheck, `lat check` or provider was executed.
- Weight-gain, FCR and finishing economics are source arithmetic only and are not runtime-confirmed.
- The economic verdict is **not verifiable** without an authorized fixed-seed run.
