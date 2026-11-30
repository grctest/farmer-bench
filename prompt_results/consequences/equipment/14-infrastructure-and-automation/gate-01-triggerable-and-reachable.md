# Gate 01 — Triggerable and reachable

Deferral, blockage, escape, outage, drift and failure cases are reachable through
public infrastructure, automation, sensor, energy and Night paths, except a drift
writer and generator-specific incident triggers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Register/inspect/repair infrastructure; buy/service automation; buy sensors; energy convert/build/settle/retire | `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` (`register_inspect_repair`, `protect_flood_assets`, `refuel_generator`, `repair_tile`), `src/farmbench/tools/registry/operations.ts#buy_automation`, `#service_automation`, `src/farmbench/tools/registry/diversification.ts#convert_field_to_energy`, `#build_digester` |
| Registration/availability predicate | Kind allow-list rejects unknown kinds; 100-asset cap; digester needs 100 head | `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS`, `#MAX_INFRASTRUCTURE_ASSETS`, `src/farmbench/engine/diversified-enterprises.ts#DIGESTER_MIN_HEAD` |
| Handler | Single dispatch choke point with idempotency key | `src/farmbench/runner/dispatcher.ts#invokeTool` (per `lat.md/navigation.md`) — committed-artifact |
| Engine mutation | Add/inspect/repair/construct writers; drainage block/outlet writers; automation buy/service writers | `src/farmbench/engine/infrastructure-assets.ts#addInfrastructureAsset`, `#inspectInfrastructureAsset`, `#repairInfrastructureAsset`, `src/farmbench/engine/water-operations.ts#setDrainageBlocked`, `src/farmbench/engine/automation-assets.ts#buyAutomationAsset` |
| Scheduler/Night caller | Night automation, power, predation, drainage-maintenance and incident passes | `src/farmbench/engine/automation.ts#runNightAutomations`, `src/farmbench/engine/power-system.ts#advancePowerNight`, `src/farmbench/engine/predation.ts#advancePredationNight` |
| Persisted state | Asset rows with condition/due/failed stamps; sensor drift in state with unit-interval invariant | `src/farmbench/engine/infrastructure-assets.ts#InfrastructureAssetState`, `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#drift` |
| Observation/alert | Due/failed, water-ops, predation, automation-condition and reserve alerts | `src/farmbench/engine/observe-alerts.ts#INFRASTRUCTURE_FAILED`, `src/farmbench/engine/water-operations.ts#waterOpsAlerts`, `src/farmbench/engine/automation-assets.ts#automationAssetConditionAlerts` |
| Recovery action | Repair, outlet clearing, fence/gate repair, generator/automation service, sensor replace, energy retire | `src/farmbench/engine/automation-assets.ts#serviceAutomationAsset`, `src/farmbench/tools/registry/diversification.ts#retire_enterprise` |
| Buyer/disposal gate | Automation resale; energy disposal proceeds net of decommission liability | `src/farmbench/engine/automation-assets.ts#sellAutomationAsset`, `src/farmbench/engine/diversified-enterprises.ts#diversifiedDisposalProceedsCents` |
| Ledger/NAV settlement | Single-post ledger and NAV scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |
| Drift writer / generator incidents | MISSING — no located writer sets sensor drift; no generator-asset-linked spill/fire trigger (generic playbooks only) | MISSING |

Verdict: Partially functional
Evidence class: source-verified
