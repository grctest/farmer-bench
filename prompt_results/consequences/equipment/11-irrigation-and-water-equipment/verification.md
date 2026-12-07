# Verification — irrigation and water equipment

All checks below are **source-derived** (static reading of the current tree). No probe was authorized or run. "Runtime not re-probed" applies to every row.

## Source-derived checks

| # | Claim | Check | Result |
|---|---|---|---|
| V1 | Order-time gate is shared by all irrigation tools | `assertIrrigationOrderGates` (`tools/registry/field-work-irrigation-gates.ts:32`) calls `checkIrrigationFeasibility` + `fieldWaterSetbackCheck`; imported by `irrigate_field`, `schedule_irrigation`, `schedule_fertigation` per `lat.md/land-water.md` | Pass (source-verified) |
| V2 | Feasibility rejects no-right, saturated, wilting, acreage, annual and well limits | `water-rights.ts:678-761` | Pass (source-verified) |
| V3 | Drought discount is applied once at feasibility and settlement | `wellCapacityMm` (`water-rights.ts:283`) used at `:747` and `:1672`; `droughtSeverityForState` (`:307`) | Pass (source-verified) |
| V4 | Settlement updates soil water, right usage and electricity exactly once | `applyIrrigateCompletion` (`water-rights.ts:1594`): `usedMl += volumeMl` (`:1792`), `postLedgerEntry` utilities/cash (`:1930`) | Pass (source-verified) |
| V5 | Burst gate is one authority | `applyBurstFromField` (`:1093`) called at `:655` and `:1616` | Pass (source-verified) |
| V6 | Winterisation deadline and asymmetric costs | `WINTERISATION_DEADLINE_DAY = 280`, `WINTERISATION_COST_CENTS = 6_000`, `BURST_PIPE_REPAIR_COST_CENTS = 65_000`, `BURST_REPAIR_WINDOW_DAYS = 21` (`water-rights.ts:927-944`) | Pass (source-verified) |
| V7 | Night is the sole burst-stamp writer and cost authority | `agronomy.ts:2120-2136` stamps + `burstCostPosted = true`; `settleAgronomyCharges` posts (`agronomy-charges.ts:44`); `repair_burst_pipe` only clears (`infrastructure.ts:634-680`) | Pass (source-verified) |
| V8 | Pump failure blocks both crop irrigation and stock water | `pumpDependentOrdersGate` (`infrastructure-assets.ts:2587`) ← `assertIrrigationOrderGates` (`field-work-irrigation-gates.ts:46`) and `waterSystemStatus` (`water-operations.ts:269`) | Pass (source-verified) |
| V9 | Night re-checks pump dependence for bound orders | `applyPumpDependentOrderExposure` (`infrastructure-assets.ts:2720`) | Pass (source-verified) |
| V10 | Caller grade/moisture/price cannot override persisted truth | `resolveIrrigationCallerInputs` (`water-rights.ts:1549`), `WATER_CALLER_INPUT_HANDLING` (`:1452`) | Pass (source-verified) |
| V11 | Drought dock reaches sale settlement | `resolveDroughtOutlets` returned only as `droughtOutletAdvisory` at `markets-tool-sell-spot.ts:862`; price computed at `:873-876` from other inputs | **Fail** → F11-1 |
| V12 | Pivot service requires an existing pivot | `servicePivot` defaults `current = 70` and writes 78 (`water-operations.ts:610-627`) | **Fail** → F11-2 |
| V13 | Night burst charge is funds-guarded | `settleAgronomyCharges` posts unconditionally; `finance.cashCents -= totalChargeCents` (`agronomy.ts:2179`) | **Fail** → F11-3 |

## Replay and year-boundary assertions (source-derived)

- **Annual right reset:** `normalizeWater` (`water-rights.ts:119`) resets `usedMl` to 0 when `lastIrrigationYearIndex !== yearIndex`, so annual allocation is a crop-year quantity, not a permanent one. Burst debt (`burstUntilDay` is an absolute `yearIndex*365+day` ordinal, `:947`), right expiry (`expiresYearIndex`), winterisation (`winterisedYearIndex`) and pivot uniformity are *not* reset by this function.
- **Right expiry persists:** `ensureFieldWater` (`:199-204`) returns `undefined` once `expiresYearIndex < yearIndex`, which surfaces as `WATER_RIGHT_EXPIRED` at settlement (`:1643-1656`).
- **Burst persistence:** `burstActive` compares an absolute ordinal (`:1035-1043`), so a burst spanning year end stays active.
- **Drought legacy:** `droughtSeverityForState` reads the active event, so severity itself is event-scoped, not permanent.

## Replay idempotency

- `repair_burst_pipe` with `burstCostPosted === true` skips the ledger (`infrastructure.ts:647`).
- `clearBurstWithSpillContainment` checks the deterministic `BURST-SP-...` id and clears without recharging on replay (`water-operations.ts:892-903`).
- `applyIrrigateCompletion` de-duplicates notices by id (`:1923-1926`).

## Explicitly not verified

- No live run confirmed that a missed winterisation actually meets a cold snap in the seeded weather for seeds 1/2/3; the predicate is source-verified but the seed-dependent `coldSnap` outcome is not.
- No runtime check of NAV (`computeNav`) response to water-stressed lots; the F11-1 conclusion is from the missing settlement wiring, not a measured NAV delta.
- No zone/grid `realism_v1` water drift was exercised.
- No tests, lint, typecheck, `lat check` or provider calls were run, per the contract.
