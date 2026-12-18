# Stage 7 — Frost, winterisation and burst pipe

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

All hazard constants, gates and repairs are live, dated and recoverable — not advisory text.

## Evidence matrix

| Claim | Source symbol / line | Evidence class | Result |
|---|---|---|---|
| `WINTERISATION_DEADLINE_DAY = 280` | `water-rights.ts:1032`; `winterisationStatus` 1062–1076 | source-verified | Pass |
| `WINTERISATION_COST_CENTS = 6,000` < burst bill | `water-rights.ts:1038`; work-order path `registry-work-orders.ts:2476–2478` | source-verified | Pass |
| `applyWinteriseCompletion` has live callers (doc-drift correction) | `engine/crop-completion.ts:1773` and `tools/registry-work-orders.ts:2583` | source-verified | Pass |
| `frostPlantingGate`: severe ≤0 °C → 0.65 stand-failure risk, else 0.3; explicit override | `water-rights.ts#frostPlantingGate` (1322–1373) | source-verified | Pass |
| `frostProtectionOutcome`: 18,000¢, lift 0.35/0.2 → survival ≤0.85 | `water-rights.ts:1382,1428–1441` | source-verified | Pass |
| `armFrostProtection` charges only eligible tender crop; Night resolves against actual tMinC | `water-operations.ts#armFrostProtection:354`, `#advanceWaterOpsNight:463–541`; caller `labor-system.ts:546` | source-verified | Pass |
| `frostGuardActiveOn` canonical guard predicate | `water-rights.ts:2102–2111`; used `water-operations.ts:485` and field status | source-verified | Pass |
| `BURST_PIPE_REPAIR_COST_CENTS = 65,000`, window 21 days | `water-rights.ts:1041,1044`; `burstPipeOutcome:1093–1112` | source-verified | Pass |
| `applyBurstToField` / `clearBurstFromField` / `pipeBurstIrrigationGate` / `repair_burst_pipe` | `water-rights.ts:1125,1153,1179,1190`; tool `infrastructure.ts:653–749` | source-verified | Pass |
| Burst physically gates irrigation and posts once | `checkIrrigationFeasibility:731–748`, `applyIrrigateCompletion:1743–1760`; `burstCostPosted` marker `infrastructure.ts:688–738` | source-verified | Pass |
| Winterisation/burst alerts name the next tool | `observe-alerts.ts:1275,1290–1291` (`winterise_irrigation`); `get_winterisation_status` `infrastructure.ts:593–648` | source-verified | Pass |

## Complete trace

- **Exposed:** `winterise_irrigation` (`field-work.ts:493`), `manage_water_ops` (arm frost/service pivot, `water-operations.ts:85`), `get_winterisation_status` and `repair_burst_pipe` (`infrastructure.ts:593,653`), `get_water_status.burst/repairDeadline`. Each registered once.
- **Reachable:** `winterise_irrigation` is M/A/E and describes the deterministic Night burst rule; `repair_burst_pipe` refuses `NO_IRRIGATION_NEEDED` when no stamp exists and `INSUFFICIENT_FUNDS` when the bill cannot be covered (unless Night already posted it).
- **Executed:** Night `advanceWaterOpsNight` resolves due arms using seeded `dailyWeather` and `frostProtectionOutcome`, stamping `frostGuardOrdinal/frostGuardSurvivalFactor` without overwriting a stronger previous-night guard. `agronomy-field-weather.ts:260–270` calls `winterisationStatus`/`burstPipeOutcome`; `agronomy-charges.ts:49` prices the burst; `agronomy.ts:2186` applies `applyBurstToField` to the field stamp.
- **Effective:** an unwinterised, overdue field meeting a cold snap is stamped `burstUntilDay = absoluteDay + 21`, charged 65,000¢, and every irrigation order is refused with `PIPE_BURST_ACTIVE` until repair. `#clearBurstFromField` removes both stamp and cost marker so a second repair cannot double-charge.
- **Observable and recoverable:** winterisation status publishes `dueDay`, `daysUntil`, `overdue`, `burstActive`, `burstUntilDay` and the correct enabling tool; the burst notice names `repair_burst_pipe`; frost result notices publish the survival factor; `waterOpsAlerts` surfaces arm outcomes.
- **Settled and durable:** the 65,000¢ bill posts once (Night as authority, or the repair tool when Night did not post); `burstCostPosted` prevents re-billing; the stamp survives ticks and is cleared only by `repair_burst_pipe`/`clearBurstWithSpillContainment`. `#assertWater` and water-ops invariants bound the records.
- **Repeatable and economical:** winterisation costs 6,000¢ before day 280 versus a 65,000¢ avoided burst; a paid close-out stands the burst check down for the crop year. Guard re-resolution cannot weaken a live guard.

Finding raised at this stage: none. The `applyWinteriseCompletion` "integration-owned" doc drift is corrected in the current source.
