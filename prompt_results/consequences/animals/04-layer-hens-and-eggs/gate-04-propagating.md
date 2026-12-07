# Gate 4 — Propagating

Verdict: **Not verifiable** (source paths documented, not re-probed).

| Trace field | Value |
|---|---|
| Spread within flock | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` seeds `withinHerdPrevalencePct` and grows it via `src/farmbench/engine/livestock-cohorts.ts#withinHerdIncidencePct` (per `lat.md/livestock-systems.md:43`). **committed-artifact** |
| Spread to egg lot | floor-egg contamination stamp flows into the collected lot as `grade:'contaminated'`, `quarantined:true`, `hazardAssay:'contaminated'` (species-husbandry.ts:426-431). **source-verified** |
| Spread to buyer | `src/farmbench/engine/food-safety.ts#eggLotContaminationShare` → shared consumption gate `UNSOUND_LOT` (per `lat.md/livestock-systems.md:173`). **committed-artifact** |
| HPAI flock-wide | `POULTRY_HPAI_ANNUAL_RISK` under `realism_v1` only; `orderStandstill`/`depopulationPlan` (livestock-reportable.ts). Not re-read. **not verified** |
| Crew / feed-water points | shared crew coupling not verified. |
| Evidence class | mixed, as tabulated. |

No runtime probe was authorized, so propagation is asserted only where source/docs
were read.
