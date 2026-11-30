# Gate 4 — Propagating (alfalfa)

Stand decline, the +2% rotation legacy and downgraded lots reach follower fields, hay storage and cash, but the wet-bale combustion caller chain is only partially confirmed.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Cut, bale, store and multi-lot sale orders move affected lots through public verbs. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | No predicate quarantines a degraded lot from shared storage or buyers. | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | `invokeTool` routes store/sale calls holding multiple lot ids. | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Rotation legacy via `rotationQualityCreditEligibleSuccessor` (+2% where eligible); pathogen pressure via `rotationPathogenPressure`; heating risk via `siloHeatingRisk`; mixing spoilage via `binMixingSpoilageShare`. | `src/farmbench/engine/crop-quality.ts#rotationQualityCreditEligibleSuccessor`, `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk`, `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare` |
| Scheduler/Night caller | Nightly agronomy and storage passes spread decline and heating risk across held lots each tick. | `src/farmbench/engine/agronomy.ts#createAgronomySystem` |
| Persisted state | Each cutting lot is independently graded; follower field records the legacy. | `src/farmbench/engine/crop-quality.ts#alfalfaForageQuality` |
| Observation/alert | Per-lot grade/moisture alerts identify which lots degraded. | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Diverting a rain-damaged lot removes it without healing neighbours. | `src/farmbench/engine/elevator.ts#buildSettlementTicket` |
| Buyer/disposal gate | Rejected lots fall to the 0.8x spot fallback or feed diversion at the same grade truth (`alfalfa` is in `CONTRACT_DISCOUNTED_CROPS` and authorised for fallback). | `src/farmbench/engine/timing-curves.ts#contractSettlementMode`, `src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR` |
| Ledger/NAV settlement | Each cutting lot settles independently; NAV aggregates without cross-subsidy. | `src/farmbench/engine/scoring.ts#computeNav` |

Gap: the wet-bale combustion-hazard refusal for hay lots past `siloHeatingRisk`, and the `mycotoxinRiskIndex` caller, are unconfirmed in this audit; heating risk is verified as a helper with silo callers, not as a hay-lot refusal gate.

Verdict: Partially functional
Evidence class: source-verified
