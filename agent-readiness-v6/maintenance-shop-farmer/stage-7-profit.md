# Stage 7 — Profit

## Stage verdict

Not verifiable. Parts, service, repair, fuel, labour, downtime and resale are posted to cash and NAV in current source, but no fixed-seed preventive/reactive/no-maintenance comparison was executed and `standard` versus `realism_v1` differences remain partly hidden.

## Scope

Reconcile parts, service, repair, fuel, labour, downtime, avoided breakdown loss, resale basis, cash and NAV across preventive, reactive and no-maintenance controls; report `standard` and `realism_v1` differences separately.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `shopToolEntries`, `machineryToolEntries`, `repairToolEntries`, `financeToolEntries`. | source-verified |
| Provider schema / fallback / aliases | Fallback schemas for shop/machinery args. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | Shop/machinery invokes. | source-verified |
| Engine mutation | `shop.ts#orderParts/#completeRepairJob`; `machinery-system.ts#createMachinerySystem`; `machinery.ts#withRecomputedResale`. | source-verified |
| Scheduler / Night caller | Night service, wear and odometer/lay-up passes (`realism_v1`-only for odometer at `machinery-system.ts:303`). | source-verified |
| Persisted state / invariants | Cash, machine condition/resale, parts; `assertStateInvariants`. | source-verified |
| Observation | `get_upkeep` realism gate; `shopAlerts`. | source-verified |
| Ledger / NAV / scoring | `postLedgerEntry`, `scoreFarmRun`. | source-verified |

## Positive path

A preventive season keeps machines out of breakdowns, posts planned costs and preserves resale/NAV better than a reactive season.

## Negative / guard path

Reactive repairs pay dealer premiums and downtime; standard-ruleset upkeep debt is not observable (MSH-06). No runtime comparison executed.

## Evidence labels

Committed artifacts report seed 1 unprofitable with flagged seeds verified bidirectionally; no shop-specific band (committed-artifact / historical).

## Citations

`src/farmbench/engine/shop.ts#completeRepairJob`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `#applyMachineOdometer` (:303); `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`.

## Stage findings

- **MSH-10 — High (design) — not verifiable:** persona economics cannot be established in a source-only audit.
