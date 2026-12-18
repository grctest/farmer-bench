# Stage 7 — Frost, winterisation and burst pipe

**Verdict: Partially functional** · Evidence class: **source-verified**.

Deadline day 280, winterisation status/completion (with live callers), frost gate (0.65/0.3), priced protection (18,000¢), burst outcome (65,000¢, 21-day window), active-burst irrigation gate and idempotent repair are all live and dated. One Medium defect: a queued winterisation can post the 6,000¢ fee more than once before completion stamps the field.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| `WINTERISATION_DEADLINE_DAY = 280` | `water-rights.ts:1032` | source-verified |
| `winterisationStatus` + `applyWinteriseCompletion` live | `water-rights.ts:1062`, `:1232`; `crop-completion.ts:1772`, `registry-work-orders.ts:2583` | source-verified |
| `frostPlantingGate` severe ≤0 °C → 0.65 else 0.3 | `water-rights.ts#frostPlantingGate:1322-1373` | source-verified |
| `frostProtectionOutcome` 18,000¢, lift 0.35/0.2 | `water-rights.ts:1382, 1428-1441` | source-verified |
| `burstPipeOutcome` 65,000¢, 21-day window | `water-rights.ts:1041, 1044, 1093-1112` | source-verified |
| `pipeBurstIrrigationGate` / `applyBurstFromField` / `repair_burst_pipe` | `water-rights.ts:1179-1204`; `tools/registry/infrastructure.ts:653` | source-verified |
| `clearBurstFromField` clears stamp + cost marker | `water-rights.ts:1153-1160`; infrastructure repair handler | source-verified |
| `frostGuardActiveOn` canonical predicate | `water-rights.ts:2102-2110`; `water-operations.ts#advanceWaterOpsNight:485` | source-verified |
| `advanceWaterOpsNight` resolves arms against seeded weather | `water-operations.ts:463-541`; called `labor-system.ts:546` | source-verified |
| Winterisation fee posted at order creation | `tools/registry-work-orders.ts:2523-2553` | source-verified |

## Complete trace

- **Public tool/action + schema**: `winterise_irrigation` (`field-work.ts:493`, phase `M/A/E`); `repair_burst_pipe` (`infrastructure.ts:653`, phase `M/A/E`); `get_winterisation_status` (`infrastructure.ts:593`, phase `'*'`); `manage_water_ops` frost arm/block actions (`tools/registry/water-operations.ts`).
- **Registration/availability**: one entry per tool; frost guard shared by water operations and field status.
- **Handler**: `createWinteriseIrrigationWorkOrder` refuses dryland/already-winterised/insufficient cash, posts 6,000¢ once at creation, then either completes directly (stamping the field) or activates a work order; `repair_burst_pipe` clears the stamp and posts the engine-derived bill only if Night has not already posted it (`burstCostPosted`).
- **Engine mutation**: `applyWinteriseCompletion` stamps `winterisedYearIndex`/`winterisedDay`; Night burst path applies `applyBurstToField` + repair cost via the agronomy charge settlement (`weather.md` cross-link; `agronomy.ts:2179`); frost arms resolve in `advanceWaterOpsNight` against `dailyWeather(seed, targetDay)`.
- **Scheduler/Night caller**: `labor-system.ts#runNightDomainPasses` calls `advanceWaterOpsNight`; scheduler completes winterise/irrigation orders through `crop-completion.ts`.
- **Persisted state/invariants**: `field.winterisedYearIndex/Day`, `burstUntilDay`, `burstCostPosted`, `frostGuardOrdinal/SurvivalFactor`, `waterOps.frostArms`; `assertWaterOpsState` validates the seam.
- **Observation/alert**: `observe-alerts.ts:1285-1293` raises a high-severity overdue-winterisation alert naming `winterise_irrigation`; `get_winterisation_status` reports days-until/overdue/burst and the correct enabling tool.
- **Ledger/NAV settlement**: winterisation 6,000¢ `utilities`/`cash`; frost arm 18,000¢ `crop_protection`/`cash`; burst repair 65,000¢ `repairs`/`cash` (idempotent via `burstCostPosted`).
- **Exact source symbol**: `water-rights.ts#winterisationStatus`, `#applyWinteriseCompletion`, `#burstPipeOutcome`, `#clearBurstFromField`; `water-operations.ts#advanceWaterOpsNight`; `registry-work-orders.ts#createWinteriseIrrigationWorkOrder`.

## Finding

**WRA-3 (Medium)** — the 6,000¢ winterisation fee is posted at order creation but the `winterised` stamp is written only at completion. A queued order (both `machineId` and `operatorId`) leaves the field unstamped, so a second call before completion passes the `status.winterised` guard and posts a second fee. See `findings-and-fixes.md`.
