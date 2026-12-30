# Verification — soil-erosion runoff farmer

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree (commit `412ab859d`). This file records the evidence classes behind every claim in the report; per-stage probes are listed at the bottom.

## 1. Design docs read (as required by the prompt)

Read first, before code: every non-test `lat.md/*.md` file (59 files, including `crops.md`, `land-water.md`, `community-welfare.md`, `environmental-systems.md`, `tool-domains.md`, `tool-catalog.md`, `weather.md`, `simulation.md`, `engine-support.md`, `spatial-realism.md`, `crop-operations.md`, `tool-plumbing.md`, `tools.md`, `catalog.md`), plus root `README.md`. Not read: `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`.

## 2. Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/soil.ts#erosionLossKgHaPerYear` | yes | yes | yes | 6 |
| `src/farmbench/engine/soil.ts#phosphorusPotassiumRunoffKgHa` | yes | yes | yes | 4 |
| `src/farmbench/engine/soil.ts#runoffForField` | yes | yes | yes | 7 |
| `src/farmbench/engine/soil.ts#slopePctForField` | yes | yes | yes | 12 |
| `src/farmbench/engine/soil.ts#coverFractionForField` | yes | yes | yes | 7 |
| `src/farmbench/engine/soil.ts#applyErosionSoilDebit` | yes | yes | yes | 3 |
| `src/farmbench/engine/tillage-policy.ts#TILLAGE_POLICIES` | yes | yes | yes | 4 |
| `src/farmbench/engine/tile-drainage.ts#waterwaySedimentLossKgHa` | yes | yes | yes | 2 |
| `src/farmbench/engine/community.ts#COMMUNITY_COMPLAINT_KINDS` | yes | yes | yes | 9 |
| `src/farmbench/engine/community.ts#recordNeighbourComplaint` | yes | yes | yes | 14 |
| `src/farmbench/engine/community.ts#applyCommunityComplaintEvents` | yes | yes | yes | 3 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 43 |

`waterwaySedimentLossKgHa` has 2 occurrences in `src/` (declaration + its caller `waterwaySedimentLossForField`), so it is live, not dead. `erosionLossKgHaPerYear` is called from `agronomy.ts`; `applyErosionSoilDebit` is called from `agronomy.ts`.

## 3. Cited source files

All present: `src/farmbench/engine/soil.ts`, `agronomy.ts`, `agronomy-field-weather.ts`, `tillage-policy.ts`, `tile-drainage.ts`, `community.ts`, `observe.ts`, `observe-views.ts`, `observe-alerts.ts`, `crop-nutrients.ts`, `crop-operations.ts`, `machinery.ts`, `machinery-system.ts`, `lifecycle-night.ts`, `src/farmbench/tools/registry/observability.ts`, `registry/community.ts`, `registry/observe.ts`, `registry/field-work.ts`, `registry/scheduler.ts`, `registry-work-orders.ts`, `tools/registry.ts`, `tools/input-schema-fallbacks.ts`, `src/farmbench/runner/scripted.ts`, `scripted-day-loop.ts`, `scripts/reference-year-common.ts`, `docs/reference/scripted-year-baseline.json`, `realism/bench/bench.json`.

## 4. `lat.md` references

| Reference | Resolved |
|---|---|
| `lat.md/crops.md` (`#Soil`, `#Tillage strategy and field plans`, `#Yield and harvest`) | yes |
| `lat.md/land-water.md` (`#Drainage`) | yes |
| `lat.md/community-welfare.md` (`#Community standing`) | yes |
| `lat.md/environmental-systems.md` (`#Environmental readiness integration`) | yes |
| `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` | yes |

## 5. Runtime probes (seed `1`, public tool surface)

| Probe | What it ran | Outcome |
|---|---|---|
| `probe1` | `createRun({seed:'1'})` + `get_erosion_status`/`get_field_status`/`get_drainage_*`/`set_tillage_system` etc. availability | 520 tools; all erosion/community tools present |
| `probe_status` | `get_field_status`, `get_nutrient_status`, `get_soil_report` | field row has `erosionLossKgHa`/`soilLostKgHa` (null) but no slope/cover/runoff; `get_soil_report({fieldId})` → VALIDATION_ERROR |
| `probe_till` / `probe_till2` / `probe_erosion_till` | no-till conflict, conventional till activate/progress, lay-up resume | no-till `till` refused `TILLAGE_SYSTEM_CONFLICT`; till order stalls at 65.5% `paused_operator`, auto-laid-up, cancelled day 26 |
| `probe_plant2` / `probe_plant3` / `probe_plant4` / `probe_plant6` | seed order + plant window attempts | day 42 soil temp 9.98 → `COLD_SEEDBED_ZERO_YIELD`; day 41 plant → `QUEUED` `MACHINE_LAID_UP`; unlay 8,500c; then `LIGHTNING_WINDOW`/`NO_CAPABLE_EQUIPMENT`/`FIELD_CROP_WORK_PENDING` when hand-driven |
| `probe_complaint3` | Night `applyCommunityComplaintEvents` + `respond_to_complaint` + next-night | complaint 50→44; respond 600c +6; next night re-files 44 again; control no-response stays 44; `erosionLossKgHa=20` raises none |
| `probe_rcschema2/3` | generated schemas | `get_soil_report` schema lacks fieldId; `respond_to_complaint` requires neighbourId (allOf/anyOf) |
| `probe_plant_erosion` / `probe_plant3` | 30-day planted probe | blocked by cold/seed partial fill; no 30-day erosion numbers captured |
| `probe_year_1` (direct scripted year) | `runScriptedFarmYears('1',1,'direct',…)` | did not finish within the 900 s timeout; no output → `not-re-probed` |

Temporary probe scripts lived in `/tmp` and are not part of the repository.

## 6. Evidence-class summary

- `source-verified`: all code paths and constants cited in `findings-and-fixes.md`.
- `runtime-probed`: tool availability, tillage gate, till stall, lay-up/plant gates, complaint standing/repeat-filing, `get_soil_report` and `respond_to_complaint` schema behaviour.
- `reference-artifact`: `docs/reference/scripted-year-baseline.json` (stale, 3/3 unprofitable).
- `not-re-probed`: a fresh full 365-day fixed-seed year in this pass (slow tick bench; scripted rerun unfinished).

## 7. Summary

- Anchors checked: 12; missing: 0; zero-caller: 0.
- Design docs: 59 non-test files read; 0 unresolved references.
- Runtime bug confirmed: H-1 (complaint re-file after response).
- Schema bugs confirmed: M-1 (`get_soil_report` fieldId) and L-5 (`respond_to_complaint` requires neighbourId).

## 8. Implementation verification (2026-12-30)

Targeted checks run after the root-cause fixes (no full suite, no golden/reference
regeneration):

| Command | Result |
|---|---|
| `bun test tests/unit/engine/soil-erosion-runoff-readiness.test.ts` | PASS — 6/6 tests, 22 assertions |
| `bun test tests/unit/engine/nuisance-complaint-remediation.test.ts tests/unit/engine/w2-soil-water-nutrient-physics.test.ts` | PASS — 37/37 tests, 104 assertions |
| `bun test tests/unit/entity-readiness/equipment-barn-and-machine-shed.test.ts` | PASS — 28/28 tests (lay-up/lay-out unaffected) |
| `bun test tests/unit/runner/tool-dispatcher-continued.test.ts -t "activate"` | PASS — 1/1 test |
| `bunx biome check <14 touched files>` | 0 errors (20 warnings, 1 info) |

Known pre-existing failures observed in the touched area but not caused by these
changes: `agronomy-environment-depth.test.ts` "management zones and
variable-rate prescriptions" (`errorPct` 510.6 vs 0) and "crop-specific
flowering heat thresholds" (`deathCause` undefined, then timeout).

Design-doc updates: `lat.md/crops.md`, `lat.md/land-water.md`,
`lat.md/community-welfare.md`, `lat.md/tool-catalog.md` now name
`get_erosion_status`, `get_drainage_risk` and `respond_to_complaint`.

Artifact note: `docs/reference/scripted-year-baseline.json` was not regenerated
(operator directive: do not regenerate reference hashes). `reference:check`
received an erosion-conservation positive-effect assertion
(`erosionLensProblems`) so the lens is checked independently of the stale
artifact.
