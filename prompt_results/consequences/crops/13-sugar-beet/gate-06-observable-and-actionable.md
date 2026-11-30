# Gate 6 — Observable and actionable (sugar beet)

Planting-deadline, frost, harvest-window, lift-quality and clamp alerts disclose cause and ids, but the defoliation-timing gate caller is unconfirmed.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Status and field-status verbs expose stand, lot and window facts to the agent. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Observation verbs remain available in every phase. | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | `buildObservation` assembles stand, frost, harvest and storage notices. | `src/farmbench/engine/observe.ts#buildObservation` |
| Engine mutation | Alerts derive from persisted stand GDD/stage and lot `storageQuality`, not projections. | `src/farmbench/engine/phenology.ts#stageForStandGdd` |
| Scheduler/Night caller | Night pass refreshes frost, harvest-window and clamp-day counts. | `src/farmbench/engine/agronomy.ts#createAgronomySystem` |
| Persisted state | Lot ids, field ids and elapsed clamp days are carried in the notice payloads. | `src/farmbench/engine/crop-quality.ts#rootHoldingWindowStatus` |
| Observation/alert | `rootHoldingAlerts` names lot, days held and `enablingTool: sell_spot`; frost/harvest alerts name the window. | `src/farmbench/engine/crop-quality.ts#rootHoldingAlerts` |
| Recovery action | MISSING — defoliation-timing work-order gate: `headerCoversCrop`/`checkMachineConfigure` verify scope, but a mistiming-consequence caller with an enabling tool is unconfirmed. | `src/farmbench/engine/machinery.ts#headerCoversCrop`, `src/farmbench/engine/machinery.ts#checkMachineConfigure` |
| Buyer/disposal gate | Alerts resolve `enablingTool` names for sale/diversion verbs. | `src/farmbench/engine/elevator.ts#buildSettlementTicket` |
| Ledger/NAV settlement | Notices never post ledger entries; observation is read-only. | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Partially functional
Evidence class: source-verified
