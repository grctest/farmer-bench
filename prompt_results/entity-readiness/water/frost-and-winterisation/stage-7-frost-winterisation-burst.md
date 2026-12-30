# Stage 7 — Frost, winterisation and burst pipe

## Scope

`WINTERISATION_DEADLINE_DAY = 280`, `winterisationStatus`,
`applyWinteriseCompletion`, `frostPlantingGate` (severe ≤0 °C → 0.65 risk, else
0.3), `frostProtectionOutcome` (18,000¢, lift 0.35/0.2), `burstPipeOutcome`,
`BURST_PIPE_REPAIR_COST_CENTS = 65,000`, `BURST_REPAIR_WINDOW_DAYS = 21`,
`pipeBurstIrrigationGate`, `applyBurstToField`/`clearBurstFromField` and
`repair_burst_pipe` — live, dated, recoverable.

## Trace — frost protection

| Step | Symbol / location | Notes | Class |
|---|---|---|---|
| Arm (Evening/M/A/E) | `manage_water_ops action:frost` → `armFrostProtection` (`water-operations.ts:370`) | eligibility via `frostProtectionEligibility`; charges 18,000¢ (`FROST_PROTECTION_COST_CENTS`), records `FrostArmRecord` with target day; caps `MAX_FROST_ARMS_PER_NIGHT = 4` and 24 retained; refuses duplicate arm, insufficient funds | source-verified |
| Resolve at Night | `advanceWaterOpsNight` (`water-operations.ts:479`) | called from `agronomy.ts` night tick and `labor-system.ts#runNightDomainPasses`; resolves due arms against seeded `dailyWeather(seed, targetDay).tMinC` via `frostProtectionOutcome` | source-verified |
| Outcome | `frostProtectionOutcome` (`water-rights.ts:1428`) | `survivalFactor = min(1, 0.5 + lift)`, lift 0.35 when ≤0 °C (0.85), else 0.2 (0.70); cost 18,000¢; non-tender arms get no guard | source-verified |
| Persist | `field.frostGuardOrdinal`, `field.frostGuardSurvivalFactor` | stamped with the guarded crop day; the canonical predicate `frostGuardActiveOn` lets a previous-night guard protect today; a stronger live guard is never overwritten | source-verified |
| Consume | `evaluateCropKillGates` (`crop-kill-gates.ts:150`) | a guarded night replaces the frost kill with `frostSurvivalFactor` (rescue only) | source-verified |
| Plant frost gate | `frostPlantingGate` (`water-rights.ts:1322`) | live at `tools/registry-work-order-planting.ts` line ~199; `failedStandRisk` 0.65 severe / 0.30 mild flows into `plantingFrostStandFails` (`work-order-planning.ts:368`) → `effectData.frostStandFailed` → `crop-completion.ts:955` population factor | source-verified |
| Harvest frost gate | `frostHarvestGateForField` (`water-operations.ts:863`) | live caller `tools/registry/perennial-blocks.ts` (block harvest); prior FW-05 "no live caller" is stale | source-verified |

## Trace — winterisation

| Step | Symbol / location | Notes | Class |
|---|---|---|---|
| Status | `winterisationStatus` (`water-rights.ts:1062`) | `winterised` only for the current year and `winterisedDay <= day`; `overdue = day > 280`; `dueDay = 280` | source-verified |
| Order | `winterise_irrigation` (`tools/registry/field-work.ts`, phase `M/A/E`) → `createWinteriseIrrigationWorkOrder` (`registry-work-orders.ts:2601`) | refuses `NO_IRRIGATION_SYSTEM`; `ALREADY_CONTAINED` with `ALREADY_WINTERISED` / `ALREADY_BOOKED`; charges 6,000¢ (`WINTERISATION_COST_CENTS`) once via ledger `utilities`/`cash` | source-verified |
| Complete | `applyWinteriseCompletion` (`water-rights.ts:1232`) | called from direct `winterise_irrigation` completion and `crop-completion.ts:1778` (queued order completion); stamps `winterisedYearIndex` / `winterisedDay` | source-verified |
| Night burst check | `agronomy-field-weather.ts:241-285` | when `hasIrrigationSystem`, `winterisationStatus` + `burstPipeOutcome(winterised, overdue, coldSnap = frost || tMinC < 0)`; emits `BURST_PIPE` notice (once per field-year) and pushes a `BurstRepairRecord` | source-verified |
| Price | `settleAgronomyCharges` (`agronomy-charges.ts:26`) | `postOnceKeyedLedgerEntry` keyed `burst-irrigation-repair:<field>:<year>`, 65,000¢ `repairs`/`cash`; `burstCostPosted` marker prevents a second charge from `repair_burst_pipe` | source-verified |
| Stamp | `applyBurstToField` (`water-rights.ts:1125`) → `agronomy.ts` map (`burstUntilDay = current + 21`) | Night is the sole writer | source-verified |

## Trace — burst pipe

| Step | Symbol / location | Notes | Class |
|---|---|---|---|
| Gate | `applyBurstFromField` / `pipeBurstIrrigationGate` (`water-rights.ts:1190`/`1179`) | blocks while `absoluteDay(year,day) < burstUntilDay` with `PIPE_BURST_ACTIVE`, `burstUntilDay`, `enablingTool: 'repair_burst_pipe'` | source-verified |
| Consumed | `checkIrrigationFeasibility` and `applyIrrigateCompletion` | shared single gate; completion no-ops with a notice if a burst started after booking | source-verified |
| Repair | `repair_burst_pipe` (`tools/registry/infrastructure.ts`, phase `M/A/E`) | rejects `UNKNOWN_FIELD`; `NO_IRRIGATION_NEEDED` when unstamped; posts 65,000¢ `repairs`/`cash` only if `burstCostPosted !== true`; clears the stamp + marker via `clearBurstFromField`; returns `settledFrom` and `enablingTool: 'winterise_irrigation'` | source-verified |
| Recover | `clearBurstFromField` (`water-rights.ts:1153`) | removes both the stamp and the posted marker | source-verified |
| Threading | `burstActive` (`water-rights.ts:1137`) | used by `get_water_status`, `get_winterisation_status`, `pipeBurstIrrigationGate` | source-verified |

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Exposed | `manage_water_ops` (frost), `winterise_irrigation`, `get_winterisation_status`, `repair_burst_pipe` — one registration each | pass |
| Reachable | no hidden gate; needs cash and an irrigation system | pass |
| Executed | arm → Night resolve; winterise → completion → stamp; Night burst → charge + stamp; repair → clear | pass |
| Effective | frost guard changes the kill-gate verdict; winterisation prevents the burst; burst blocks irrigation; repair reopens it | pass |
| Observable | status tools + winterisation notices + winterisation alerts; no dedicated burst alert → FW05-02 | partial |
| Recoverable | `repair_burst_pipe` returns the next enabling tool; re-arm/winterise paths idempotent | pass |
| Dated | target day, winterised day/year, `burstUntilDay` all persisted | pass |
| Repeatable (source) | per-year stamping; `burstIrrigationRepairOnceKey` is year-scoped | pass |

## Caveats

- FW05-02 (Medium): no burst alert entry in `waterOpsAlerts` / `buildObservation`
  alerts; discoverable only via status tools.
- FW05-05 (Low): the 21-day repair window is not exposed numerically.
- The burst itself is deterministic given the seeded weather (no extra burst
  RNG); its timing is still seed-driven through `dailyWeather`.

## Status

Evidence class: `source-verified`. Outcome: functional core hazard cycle.

