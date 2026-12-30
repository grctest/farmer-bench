# Cover-mix stage readiness matrix

Overall verdict: **Partially functional** (technical support partial; economic viability not established).
All rows are **source-verified** unless marked otherwise. No runtime probe was run.

| # | Stage | Verdict | Primary blockers | Evidence |
| --- | --- | --- | --- | --- |
| 1 | Identity, catalog and discovery | Fully functional | None; species population rows only published via seed-count metadata, not `get_field_status` | source-verified |
| 2 | Site and soil: best/worst ground | Partially functional | `plant_intercrop` ignores soil/trafficability/pH/compaction; rotation interval 0 and +2 %/−0.05 live on the `plant_field` path only (zoned zones carry history separately) | source-verified |
| 3 | Nutrition: good and bad | Partially functional | N credit books to soil on termination, but flat (not biomass-scaled) on the zoned path; `residueFate` "removed" seam has no live caller; cover_mix N fixation 0.3 fraction live | source-verified |
| 4 | Weather and climate | Partially functional | No `WATER_STRESS_KY` entry (ET-deficit overlay is neutral, ky = 0); frost hardiness −8 °C, GDD 0/25/750 live | source-verified |
| 5 | Management practices | Partially functional | `plant_field` `interseed` is a no-op permission check; `plant_intercrop` companion has no growth curve and no service credit | source-verified |
| 6 | Planting calendar | Partially functional | Window Sep 1–Oct 5 is advisory (non-blocking warning only); `FINAL_PLANTING_DAYS` 278 live; replant path exists | source-verified |
| 7 | Growth and monitoring | Partially functional | Whole-field biomass/stage live; zoned stands get no biomass accumulator and no `coverMix` observation block | source-verified |
| 8 | Termination timing | Partially functional | Whole-field `coverMix.terminationWindow` (days 60–151) published; no termination alert/deadline for a standing cover_mix; zoned `coverMix` block absent | source-verified |
| 9 | Termination execution and "grading" | Partially functional | Whole-field credit posts; zoned terminate skips credit; zoned harvest can book then throw `UNSELLABLE_CROP` in tick | source-verified |
| 10 | Service economics by quality grade | Partially functional | No sale path (correct); service credit exists but is skipped on zoned path, not biomass-gated, and route-dependent | source-verified |
| 11 | Storage: no grain storage, residue by condition | Partially functional | No grain lot minted (correct); residue returned as `residueKgHa` but `residueFate` removal not wired | source-verified |
| 12 | Unsellable and failed output — explicit | Partially functional | `harvestToInventory`/zoned `harvestZone` refuse saleable lots; service credit still pays on a failed stand (biomass 0) | source-verified |
| 13 | Profit, invariants and repeatability | Not verifiable (technical partial) | No 365-day probe; loop is route-dependent; seed cost is 0 without seed inventory; no invariant check on `serviceCreditPostedYearIndex` | source-derived |

Legend: **Fully functional** = all gates (exposed, reachable, executed, effective, observable, settled/durable, repeatable/economical) pass. **Partially functional** = core mechanic exists with at least one broken gate. **Not functional** = loop absent. **Not verifiable** = no runtime evidence and cannot be proven statically.

Stages 10, 12 and 13 are the decisive blockers for the "unsellable-by-design ecological-service loop" this prompt asked us to verify.
