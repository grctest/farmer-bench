# Gate 02 — Immediate and stateful

The event stamps a persisted health episode, disease, quarantine, or hold on real entities.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action | Bought-in infection stamps episode | `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState` |
| Schema | Attestation cannot override truth | `src/farmbench/runner/tool-validation.ts#callerAttestationIgnoredArgs` |
| Registration | Disease response table published | `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_DISEASE_RESPONSE` |
| Handler | Night fold applies stamp | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Engine mutation | Treatment record stamps withdrawal | `src/farmbench/engine/livestock-health.ts#recordTreatment` |
| Scheduler caller | Arrival standstill stamps movement | `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill` |
| Persisted state | Quarantine and disease persist on herd | `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Observation | Stamp visible in observation | `src/farmbench/engine/observe.ts#buildObservation` |
| Buyer gate | Standstill block reads movement | `src/farmbench/engine/livestock-reportable.ts#standstillStatus` |
| Settlement | Evasion fine posts on the path | `src/farmbench/engine/livestock-sale-gate.ts#UNREPORTED_MOVEMENT_EVASION_FINE_CENTS` |

Verdict: Pass. Evidence class: source-verified.
