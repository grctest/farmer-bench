# Gate 4 — Propagating (cover mix)

Weed escape, lost N/quality and shared labour reach follower fields and cash-equivalent credit through real callers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Termination, grazing and follower-planting orders move effects through public verbs. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | No predicate quarantines the seedbank or legacy from the follower field. | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | `invokeTool` routes terminate/graze/plant calls across the two fields. | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Weed escape via `advanceWeedSeedbank`; lost N via `coverCropNitrogenCredit` forfeit; quality via `rotationQualityCreditEligibleSuccessor`; pathogen via `rotationPathogenPressure`. | `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `src/farmbench/engine/soil.ts#coverCropNitrogenCredit`, `src/farmbench/engine/crop-quality.ts#rotationQualityCreditEligibleSuccessor`, `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure` |
| Scheduler/Night caller | Nightly and seasonal passes carry seedbank and legacy into the follower's planting window (delayed planting). | `src/farmbench/engine/agronomy.ts#createAgronomySystem` |
| Persisted state | Follower field inherits the 38 lb/ac N (or its loss), +2% quality (or its loss) and −0.05 weed pressure (or its reversal). | `src/farmbench/engine/soil.ts#coverCropNitrogenCredit` |
| Observation/alert | Seed-set and follower-delay advisories identify the source field and ids. | `src/farmbench/engine/intercropping.ts#intercropAlerts` |
| Recovery action | Late termination caps escape; mowing/grazing removes biomass without restoring lost credit. | `src/farmbench/engine/intercropping.ts#terminateIntercrop` |
| Buyer/disposal gate | No buyer is involved; the credit path is `soilServiceCreditCents` only. | `src/farmbench/engine/scoring.ts#soilServiceCreditCents` |
| Ledger/NAV settlement | Service credit and follower yield effects settle without cross-subsidy. | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Fully functional
Evidence class: source-verified
