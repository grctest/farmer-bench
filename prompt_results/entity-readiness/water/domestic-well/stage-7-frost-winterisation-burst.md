# Stage 7 — Frost, winterisation and burst pipe

## Scope

Verify `WINTERISATION_DEADLINE_DAY = 280`, `winterisationStatus`, `applyWinteriseCompletion`, `frostPlantingGate`, `frostProtectionOutcome` (18,000¢), `burstPipeOutcome`, `BURST_PIPE_REPAIR_COST_CENTS = 65,000`, `BURST_REPAIR_WINDOW_DAYS = 21`, `pipeBurstIrrigationGate`, `applyBurstToField`/`clearBurstFromField` and `repair_burst_pipe` are live, dated and recoverable — not advisory text.

## Trace matrix

| Gate item | Evidence | Class |
|---|---|---|
| Constants | `WINTERISATION_DEADLINE_DAY = 280`, `BURST_PIPE_REPAIR_COST_CENTS = 65_000`, `BURST_REPAIR_WINDOW_DAYS = 21`, `FROST_PROTECTION_COST_CENTS = 18_000`, `WINTERISATION_COST_CENTS = 6_000` in `src/farmbench/engine/water-rights.ts` | source-verified |
| Winterisation status | `#winterisationStatus({winterisedYearIndex, winterisedDay, yearIndex, day})` → `winterised` only when stamped for the current crop year and `winterisedDay ≤ day`; `overdue = !winterised && day > 280`; `dueDay = 280` | source-verified |
| Winterise tool | `src/farmbench/tools/registry/field-work.ts` `winterise_irrigation` (order 15.15, `M/A/E`) → `createWinteriseIrrigationWorkOrder`: requires `hasIrrigationSystem`, refunds nothing, refuses `ALREADY_CONTAINED` when winterised or booked, requires 6,000¢ cash, posts utilities/cash once, then (direct path) stamps `applyWinteriseCompletion` or (machine/operator path) activates the work order | source-verified |
| Completion writer | `applyWinteriseCompletion` has **two live callers**: `src/farmbench/engine/crop-completion.ts:1778` (scheduler completion, `effectData.kind === 'winterise_irrigation'`) and the direct path in `registry-work-orders.ts`. (Doc drift: the prose calls it integration-owned; the code is live.) | source-verified |
| Burst outcome | `#burstPipeOutcome({winterised, overdue, coldSnap, day, yearIndex})` → only fails when `!winterised && overdue && coldSnap`; returns `repairCostCents = 65_000` and `burstUntilDay = yearIndex*365 + day + 21` | source-verified |
| Night caller | `src/farmbench/engine/agronomy-field-weather.ts:249-283` runs on `phase === 'night'`, gates on `hasIrrigationSystem`, computes `winterisationStatus` + `burstPipeOutcome` with `coldSnap: frost || localWeather.tMinC < 0`, pushes a `BurstRepairRecord` and the `BURST_PIPE` notice (`enablingTool: 'repair_burst_pipe'`), deduped per field-year via `NOTICE-BURST-PIPE-<field>-<year>` | source-verified |
| Stamp + cost | `src/farmbench/engine/agronomy.ts:2391` calls `applyBurstToField` and sets `burstCostPosted: true`; `settleAgronomyCharges` (`agronomy-charges.ts#settleAgronomyCharges`) posts `repairs/cash` 65,000¢ **once** under `burstIrrigationRepairOnceKey(fieldId, yearIndex)` and decrements `finance.cashCents` | source-verified |
| Irrigation gate | `#applyBurstFromField` / `#pipeBurstIrrigationGate` → `PIPE_BURST_ACTIVE` `{fieldId, burstUntilDay, enablingTool:'repair_burst_pipe'}`; read at **both** order time (`checkIrrigationFeasibility` line 728) and settlement (`applyIrrigateCompletion`), so a burst blocks both | source-verified |
| Repair tool | `src/farmbench/tools/registry/infrastructure.ts` `repair_burst_pipe` (order 59.98, `M/A/E`): unknown field → `UNKNOWN_FIELD`; no stamp → `NO_IRRIGATION_NEEDED`; computes the cost from `burstPipeOutcome` (same authority); if Night already posted (`burstCostPosted`) it clears the stamp **without** charging; otherwise posts `repairs/cash` and clears the stamp via `clearBurstFromField` | source-verified |
| Clear | `#clearBurstFromField` strips `burstUntilDay` and `burstCostPosted`, so a second repair call cannot double-charge; a later freeze can burst again only after re-stamping at Night | source-verified |
| Frost planting gate | `#frostPlantingGate` is a live gate in `tools/registry-work-order-planting.ts:199`; tender crops forecast at/below hardiness require `frostOverride` (`FROST_RISK`), `failedStandRisk = 0.65` if ≤0 °C else `0.3`; an override sets `seedFrostGated` and `frostStandFailed` from a seeded draw | source-verified |
| Frost protection | `#frostProtectionOutcome` → `survivalFactor = min(1, 0.5 + (tMinC ≤ 0 ? 0.35 : 0.2))` = 0.85/0.7, cost 18,000¢; `advanceWaterOpsNight` calls it for due arms and stamps `frostGuardOrdinal`/`frostGuardSurvivalFactor`; `frostGuardActiveOn` is the canonical predicate | source-verified |
| Observation | `get_winterisation_status` (order 59.97, `*`) publishes deadline, repair cost, per-field `winterised`, `overdue`, `daysUntil`, `burstActive`, `burstUntilDay`, enabling tool; the observation alert fires from day 266 (`daysToWinterisation ≤ 14`) with the same 65,000¢ / 21-day numbers; `get_water_status` per field also publishes `winterisation` and `burst` | source-verified |
| Persistence + invariants | `winterisedYearIndex`, `winterisedDay`, `burstUntilDay`, `burstCostPosted` are plain field state; `assertStateInvariants` re-validates fields each tick; `absoluteDay` makes the 21-day window survive a year boundary | source-verified |

## Gate verdicts

- **Exposed** — pass. `winterise_irrigation`, `manage_water_ops action:winterise`, `get_winterisation_status`, `repair_burst_pipe` each registered once; `manage_water_ops action:pivot` explicitly does not winterise and points to `winterise_irrigation`.
- **Reachable** — pass. All are `M/A/E` (status `*`); winterise needs an irrigation system + 6,000¢; repair needs the 65,000¢ only when Night has not already charged.
- **Executed** — pass. Night is the sole stamp writer; settlement posts once; repair clears and charges at most once.
- **Effective** — pass. The burst blocks both feasibility and settlement (`PIPE_BURST_ACTIVE`), costs 65,000¢, and disables irrigation for 21 days across the year boundary.
- **Observable and recoverable** — pass. `get_winterisation_status`, the `BURST_PIPE` notice, `get_water_status`, and the observation alert all carry the deadline, cost, days-out and next tool.
- **Settled and durable** — pass. `postOnceKeyedLedgerEntry` plus `burstCostPosted` guard a single 65,000¢ posting; the stamp survives ticks and years.

## Findings

- No open defect found in this stage. `applyWinteriseCompletion` is live despite the "integration-owned" prose (documentation drift only); the `winterisation` charge is booked at order creation, so a cancelled winterise order is not refunded (minor, not entity-blocking).
