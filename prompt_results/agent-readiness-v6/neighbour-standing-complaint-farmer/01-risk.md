# Stage 1 - Risk

Drift-complaint risk is a pure, state-derived function of seeded weather,
neighbour geometry and exposure, and the hold/proceed decision shares one
tolerance authority with the label engine. Caller wind is ignored.

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `get_drift_risk` (`cropId`/`crop`, `fieldId`/`field_id`, advisory `windMs`, `windDirectionDeg`) | `communityToolEntries` order 91, domain `community`, phase `*` | `get_drift_risk` invoke | Read-only: `driftComplaintRisk` + `sprayDriftDecision` + `waterSetbackGate` | N/A | No mutation | Returns risk, decision, crop neighbours, water setback and neighbour rows; `enablingTool: spray_field` | None | `src/farmbench/tools/registry/community.ts:1864-1921` | source-verified |
| Reachable | Same | Always available | Same | Weather from `dailyWeather(seed, day)`; caller wind values are echoed in `ignoredArgs`, never used | - | - | - | - | `src/farmbench/tools/registry/community.ts:1870-1894` | source-verified |
| Effective | Same | Same | `driftComplaintRisk(state, weather, sprayedCropId)` | Sums per exposed neighbour: `0.6 x sensitivity x proximity x (0.4+0.6 x windFactor) x alignment`, capped 0.9; sensitivity 1.0 water, 0.9 sensitive/beekeeper, 0.5 town, 0.7 farm; proximity `1/(1+d^2)`; wind factor `min(1.5, windMs/5)`; unknown direction = 0.5 alignment | - | Pure; no persistence | - | - | `src/farmbench/engine/community.ts#driftComplaintRisk` | source-verified |
| Exposure filter | Same | Same | `neighbourIsDriftExposed` -> `neighbourWithinDriftDistance` | Kind-specific max distance (farm/beekeeper/water 1.5 km, town/food bank/co-op 3 km); food bank and co-op never drift-exposed; farm must match sprayed crop when supplied | - | - | - | - | `src/farmbench/engine/community.ts#neighbourIsDriftExposed`, `#DRIFT_KIND_MAX_DISTANCE_KM` | source-verified |
| Tolerance parity | `get_drift_risk`; spray label readout | Same tool; `checkApplicationLabel` | `sprayDriftDecision` | Maps shared `application-constraints.sprayDriftDecision` at `SPRAY_DRIFT_RISK_TOLERANCE` 0.25 to `PROCEED`/`HOLD` | - | - | - | - | `src/farmbench/engine/community.ts#sprayDriftDecision`, `#SPRAY_DRIFT_RISK_TOLERANCE`; `src/farmbench/engine/application-constraints.ts#sprayDriftDecision` | source-verified |
| Consequential use | spray work order apply | `applySprayWorkOrder` | `crop-interventions` reads risk as a probability factor (`1 + risk`) and files complaints only when the seeded roll passes | Night/completion of the spray order | Notice id `NOTICE-SPRAY-DRIFT-<order>-<neighbour>` | - | Standing debit (stage 2) | `src/farmbench/engine/crop-interventions.ts:380-420` | source-verified |

## Walk decision

- `driftComplaintRisk` derives complaint likelihood from wind and neighbour
  state, never a caller flag: **present**. The buffer distance is not an input
  (see F112-03), though the buffer is enforced separately by the label gate.
- Fully functional: **yes** for the risk readout; the buffer omission is a Low
  fidelity gap, not a dead loop.
