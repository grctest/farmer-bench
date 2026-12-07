# Gate 4 — Propagating (`winter_wheat`)

Gate verdict: **Pass / Partial**

| Trace | Value |
|---|---|
| Public tool/action and schema | Next planting, shared combine/bin/straw buyer |
| Registration / availability | Rotation reads `fieldHistory` (`field-history.ts:644-663`) |
| Handler | `applyPlantCompletion`; `applyHarvestCompletion` |
| Engine mutation | Rotation quality/pathogen factor (`agronomy.ts:2031`); straw lot (`crop-completion-harvest.ts:1520-1557`) |
| Scheduler/Night caller | Agronomy tick |
| Persisted state / invariants | `fieldHistory` (4 seasons), `weedSeedbank`, straw inventory |
| Observation / alert | Rotation warnings |
| Recovery action | Rotate |
| Buyer / disposal gate | Straw sale via inventory |
| Ledger / NAV settlement | Yield factor; straw lot value |
| Source symbol | `crop-quality.ts#rotationPathogenPressure`; `field-history.ts#rotationAcceptance` |
| Evidence class | source-verified |

## Assessment

Propagation to the next crop via rotation quality and residue is real, and straw is a genuine byproduct. The weakness is bookkeeping: harvest history is written under the harvest year, and no planting row exists, so cross-year wheat seasons are attributed oddly (see W-03).
