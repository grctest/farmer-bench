# Stage 6 — Wear, service and breakdown

**Entity:** `grain_dryer` / `DryerState` · **Verdict: Partially functional** (GD-05)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `service_automation`; `get_machinery_status` | source-verified |
| Handler / gate | `registry/storage.ts#dryerIsServiced:286-292` (reads `outOfService`/`conditionPct`) | source-verified |
| Automation wear | `automation-assets.ts:237-239,468` (controller condition, -1/service) | source-verified |
| Missing dryer wear pass | `applyMachineWear`/`breakdownHazard` (`machinery.ts:232,266`) apply to `state.machinery.machines`, not `state.dryer`; no `state.dryer` roll in `machinery-system.ts` | source-verified |
| Observation / ledger | `observe-alerts.ts`; `ledger.ts:141` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Failed dryer removes drying capacity | `dryerIsServiced:286-292` | source-verified | Effective | PASS |
| Wet lot stays on holding clock when dryer fails | `storage-logistics.ts:405` | source-verified | Effective | PASS |
| Controller condition wears via automation assets | `automation-assets.ts:237` | source-verified | Effective | PASS |
| Dryer itself wears with running hours | no Night pass on `state.dryer` | source-verified | Effective | FAIL (GD-05) |
| Pre-failure alert | `observe-alerts.ts` (controller notices) | source-verified | Observable | PARTIAL |

**Gates:** Exposed/Reachable/Executed PASS · Effective PARTIAL · Observable PARTIAL · Settled PASS · Repeatable PARTIAL.

**Findings:** GD-05 (Medium).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
