# Consequence audit — potato (`potato`)

Scope: the `potato` stand (catalog plant Mar 25–May 5, optimum Apr 5–25; 1,350 GDD at 7.2/29 °C base/upper; final-planting day 140), the crop-scoped machines `potato_planter_4row`/`potato_harvester_2row`, a solanaceous predecessor stand on a dynamic `fieldId`, the contract/specialty outlets `processor`/`food_hub`/`direct_csa` (plus the `ware_potato` programme), and the dynamic cellar/cure lot id.

## Run identity

| Item | Value |
|---|---|
| Prompt | `prompts/consequences/crops/12-potato.md` |
| Seed | `1` declared; repeats `2`/`3` declared, not executed |
| Ruleset | `standard` per the audit contract (the codebase's only persisted ruleset literal today is `realism_v1`; opening realism zones are unconditional, see caveat) |
| Opening scenario | Canonical opening: one leased 40-acre field `F-001` with a two-strip zone layout; no potato stand at opening |
| Opening NAV | 35,110,638¢ holding basis (committed reference artifact, seed 1, `docs/reference/scripted-year-baseline.json`) |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730-day reasoning for rotation/pathogen and year-boundary claims |
| Realism variant | `realism_v1` for zone/weather seams |
| Runtime probing | **Not re-probed.** No dispatcher probe was authorized; no tests, lint, typecheck, `lat check`, full checks or live providers were run. |

Evidence classes used below: **source-verified** (read from `src/`), **committed-artifact** (catalog JSON, lat.md, committed reference artifacts), **runtime-probed** (none in this audit), **historical** (prior `prompt_results/` text, used only as a lead).

## Overall verdict

**Partially functional.**

**Technical-support result: Partially functional.** The potato consequence chain is real in the whole-field path: a planted stand, weather/rotation-driven late-blight pressure, harvest cure/grade and storability, nightly cellar rot with bounded loss, paid clamp protection, frost exposure of stored roots, a mandatory next-season plow, contract-gated sale, and single-post settlement all exist with live callers. It is not fully functional because (a) the unconditional opening zone layout routes the field through the zoned crop path, which never computes potato blight pressure or the whole-field pest/water/nutrient quality and never stamps bruise/stone dockage at harvest; (b) an unharvested potato season writes no carry-over marker and the marker family has no planting-row writer; (c) the strict contract gate contradicts the published "0.8x fallback / no hard gate" observation and names a non-existent enabling tool; (d) a mature potato stand is exempt from frost kill and in-ground rot; (e) curing is a stamped number rather than a process; and (f) post-harvest grading and the `ware_potato` programme can upgrade a sample lot past its persisted grade.

**Economic result: Partially functional, with material distortion.** At catalog inputs a potato acre grosses 550 cwt × 1,200¢ = 660,000¢ ($6,600) at the yield ceiling, with a provisional 18% yield band ($5,412–$7,788), against 61,600¢/ac seed ($616; 2,200 lb × 28¢), a 20%-of-gross harvest-cost term, $26,000 + $68,000 machine capital (or $585 + $1,530/month lease), and a root-store capital quote of 475¢/bu-equivalent (about $87,000 for a 10-acre crop and $348,000 for a 40-acre crop at ceiling yield, because the auto-created store is sized at 2× the lot). Unsigned potato cannot be sold at all through the ordinary outlets: spot, direct and specialty settlement all route through `settledLotPriceCents`, which hard-refuses strict crops without a buyer record (specialty settlement passes only when its own signed contract id is supplied), while harvest still books the 0.8 fallback value. The direct channels differ materially (direct/CSA +22%, food hub +8% and requires `local_csa`, spot 0%). These are catalog-derived bands, not realized outcomes.

## Coverage caveats

- No runtime probe was authorized, so no dispatcher success, no 365/730-day run and no seed 2/3 result is claimed. The two v6 persona-lens registries contain no potato lens, so there is no committed potato counterfactual artifact.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` were read in full; the remaining top-level `lat.md/` design docs were read/search-traced where they name potato, root storage, rotation, scheduling, scoring or contracts. `lat.md/tests/**` and `lat.md/.cache/**` were excluded. Web-client/operator-dashboard UI depth was not re-read beyond its design index.
- Realism zones are attached to the opening field unconditionally (`src/farmbench/engine/scenario.ts#attachRealismZonesToField`: "Realism zones are unconditional"). The zoned-vs-whole-field asymmetry in F1 is therefore load-bearing for the standard opening, not an edge mode.
- Prior reports under this folder are **historical** only; they were re-read as leads after the source trace and are reconciled in `findings-and-fixes.md#resolved-since-prior-audit`.
