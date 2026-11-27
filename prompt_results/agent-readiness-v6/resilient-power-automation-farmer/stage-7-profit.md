# Stage 7: Profit — resilient-power-automation-farmer

## Stage verdict

Not verifiable (technical gaps open; economics unmeasured — source-verified wiring only)

## Scope

Reconcile automation capital, service, fuel, protected yield, avoided shrink, cash and NAV across repeated outages and a no-backup control.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | Full power/automation/infrastructure/finance/observation tool set (single registered entries) | source-verified |
| Provider schema / fallback / aliases | Schemas cover asset/rule/outage args; dry_run only where supported | source-verified |
| Dispatcher validation | Dispatcher idempotency, phase locks, bankruptcy gate and typed rejections apply across cycles | source-verified |
| Handler | Handlers at stages 1-6 reach real power/automation/infrastructure state with the noted gaps | source-verified |
| Engine mutation | Capital, fuel, service and shrink post through balanced ledger/state changes; `computeNav` consumes persisted truth | source-verified |
| Scheduler / Night caller | Night power/automation/infrastructure/shrink passes are live | source-verified |
| Persisted state / invariants | Unique asset/order ids and bounded records survive ticks via invariants | source-verified |
| Observation / alert | `buildObservation` exposes power, automation, asset condition and alerts with enabling tools | source-verified |
| Ledger / NAV / scoring | `scoreFarmRun` returns dual-basis NAV; `uptimeConditionAdjustment` and power continuity affect stewardship signals | source-verified |

## Positive path

Repeated outage and repair cycles can be expressed through the public tools and reach terminal state with balanced ledgers and reconciled NAV.

## Negative / guard path

The fuel/cost mismatch and hidden capital buckets mean the uptime economics are not faithfully observable; no runtime run establishes persona profitability.

## Exact source citations

- src/farmbench/engine/scoring.ts#scoreFarmRun#uptimeConditionAdjustment
- src/farmbench/engine/ledger.ts#postLedgerEntry
- src/farmbench/engine/state/invariants.ts#assertStateInvariants
- docs/reference/scripted-year-baseline.json

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


- **M-39-1 (Medium)** — Fuel/cost mismatch.
- **M-39-2 (Medium)** — Capital buckets hidden.
