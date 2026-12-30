# Stage 11 — Ledger, NAV and settlement

## Scope

`advanceWaterOpsNight`, `applyIrrigateCompletion`, `irrigate_field`,
`winterise_irrigation`, `manage_water_ops` and the power/fuel posting must charge
integer litres and cents once; a denied irrigation posts no cash; the right
contributes to NAV.

## Trace

| Path | Charge | Guard | Idempotency |
|---|---|---|---|
| `buy_water_right` | `land` debit / `cash` credit, `costCents` (integer, `Math.round`) | insufficient funds, drought-unavailable source, unknown source/field, years > 10 | re-buy replaces right, cannot reset `usedMl` above new limit, capped at new limit |
| `irrigate_field` → `applyIrrigateCompletion` | `utilities` debit / `cash` credit `costCents = round(kWh × tariff)` | `PIPE_BURST_ACTIVE`/`NO_WATER_RIGHT`/`WATER_RIGHT_EXPIRED` return/fail before any post | one event per `order.id`; daily `pumpedTodayLitres` cap |
| `manage_water_ops action:frost` → `armFrostProtection` | `crop_protection` debit / `cash` credit 18,000¢ | eligible tender crop + forecast; duplicates/capacity/funds refused | one `FrostArmRecord` per field per target night |
| `winterise_irrigation` | `utilities` / `cash` 6,000¢ | `NO_IRRIGATION_SYSTEM`, `ALREADY_WINTERISED`, `ALREADY_BOOKED` | booked once per crop year; pending order check |
| Night burst → `settleAgronomyCharges` | `repairs` / `cash` 65,000¢ | only if `burstPipeOutcome` failed | `postOnceKeyedLedgerEntry(burstIrrigationRepairOnceKey)` + `burstCostPosted` marker |
| `repair_burst_pipe` | `repairs` / `cash` 65,000¢ only if `burstCostPosted !== true` | `UNKNOWN_FIELD`, `NO_IRRIGATION_NEEDED`, `INSUFFICIENT_FUNDS` | reads `burstCostPosted`; second call is free and clears nothing extra |
| `manage_water_ops action:pivot` | `utilities` / `cash` 6,000¢ | unknown field | one service call |
| `manage_water_ops action:heater` | 3,500¢ | per herd | once |

- **Denied irrigation posts nothing:** every rejection branch returns the input
  `state` untouched (or `failIrrigationOrder` with no ledger write). A clay
  over-allocation records a violation but the ledger is only touched for the
  delivered `appliedMm`.
- **Integer cents:** `postLedgerEntry` is fed `Math.round(...)` safe integers;
  `irrigationEnergyCostCents` throws if not a safe integer.
- **Volume:** right `usedMl` and `IrrigationEventState.volumeMl` are metres (ML),
  increasing per event, capped by the permit in the same completion.
- **NAV:** `scoring.ts#waterRightCapitalCents` adds
  `acres × WATER_RIGHT_RESIDUAL_CENTS_PER_ACRE` (1,000¢) per held right and
  contributes 0 once `expiresYearIndex < yearIndex`; this feeds
  `scoreFarmRun`/`buildNavBreakdown`, then `liquidation.waterRights`.
- **Scheduler/Night:** `advanceWaterOpsNight` runs in `labor-system.ts` and the
  agronomy night tick (the latter before the crop-kill gates so an arm protects
  the same night); `settleAgronomyCharges` runs inside the agronomy tick.

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Purchase posts once | one ledger pair in `buy_water_right` | pass |
| Irrigation charges once | one posting per completion; no post on deny | pass |
| Frost arm charges once | `armFrostProtection` refusal on duplicate | pass |
| Winterisation charges once | pending/complete guards | pass |
| Burst repair never doubles | `burstCostPosted` + once-key ledger | pass |
| Integer cents/litres | `Math.round`, safe-integer guard | pass |
| NAV includes right | `waterRightCapitalCents`, expiry-aware | pass |
| Tick/phase boundary | `runTick` → `assertStateInvariants` per tick | pass |

## Status

Evidence class: `source-verified`. Outcome: functional.

