# Findings and fixes — soil-erosion runoff farmer

Severity-ranked, re-derived from the current tree on 2026-12-28 (commit `412ab859d`). Evidence classes: `source-verified`, `runtime-probed`, `reference-artifact`.

Prior resolved items are recorded at the end for continuity: former H-1 (agent-visible runoff ignored slope), `applyErosionSoilDebit` dead code, and settlement bypassing conveyance-aware sediment are resolved in the current tree.

---

## [High] H-1 — Answering a runoff complaint re-arms it the next Night

- **Evidence:** `runtime-probed` (`/tmp/probe_complaint3.ts`), `source-verified`.
- **Symptom:** with `erosionLossKgHa = 300`, Night files `COMPLAINT_RUNOFF` against the water body (standing 50 → 44). `respond_to_complaint` succeeds (600c, +6 standing → 50) and replaces the notice with `COMPLAINT_RESPONDED`. The very next Night files a fresh `COMPLAINT_RUNOFF` (standing 44 again, `complaints = 2`), while **not** responding leaves the 7-day window intact (no new complaint). The agent pays a mitigation every night to hold standing, and the "response" is strictly worse than ignoring the notice.
- **Where:** `src/farmbench/engine/community.ts`
  - `applyCommunityComplaintEvents` (~1729) recency gate checks only for a notice whose `id` matches the day or whose `code === COMPLAINT_<KIND>` within 7 days.
  - `src/farmbench/tools/registry/community.ts` `respond_to_complaint` (~1816) filters the original notice out of `state.notices` and pushes `COMPLAINT_RESPONDED`.
- **Fix:** keep the original notice (mark it responded / filter it out of the agent-facing alerts instead of deleting it), or have the recency gate match `COMPLAINT_RESPONDED` + the kind within the window. Simplest: in `respond_to_complaint`, do not drop the complaint notice from `state.notices`; set a `respondedAtTick` and have `communityComplaintAlerts`/`isComplaintNoticeCode` skip it. In `applyCommunityComplaintEvents`, also treat `COMPLAINT_RESPONDED` as a hit for the recency lookback.

## [High] H-2 — The only published 365-day baseline never exercises erosion and is stale

- **Evidence:** `reference-artifact`, `source-verified`.
- **Symptom:** `docs/reference/scripted-year-baseline.json` reports seeds 1–3 all unprofitable (−23.0M / −27.5M / −16.6M cents) with 0 harvested crop lots and still labels the ruleset `standard`. The current default opening NAV is 22,137,700c vs. the artifact's 35,110,638c. The scripted driver (`src/farmbench/runner/scripted.ts` + `scripted-day-loop.ts`) never calls `set_tillage_system` or `start_work_order('till')`, so the erosion/tillage tech tree is absent from the baseline. The published reference is therefore not a measure of this lens.
- **Where:** `docs/reference/scripted-year-baseline.json`; `src/farmbench/runner/scripted.ts:478`; `scripts/reference-year-common.ts` (`REFERENCE_SEEDS`); `scripts/reference-year.ts`.
- **Fix:** regenerate the artifact under `realism_v1`, add an erosion-aware scripted scenario (set `no_till`/`reduced`, plant, harvest, report `erosionLossKgHa`, `soilLostKgHa`, P/K deltas and NAV), and add a `reference:check` assertion for a positive erosion effect.

## [Medium] M-1 — `get_soil_report` rejects the `fieldId` that `get_erosion_status` recommends

- **Evidence:** `runtime-probed` (`/tmp/probe_schema.ts`, `/tmp/probe_status.ts`), `source-verified`.
- **Symptom:** `invokeTool(session,'get_soil_report',{fieldId:'F-001'})` → `VALIDATION_ERROR: issues: [{path:"", message:"must NOT have additional properties"}]`. `get_erosion_status` returns `enablingTool: 'get_soil_report'`. The generated read schema only exposes `cursor, days, from_day, limit, mode, to_day, year_index, zone_id`, omitting `fieldId`/`field_id`.
- **Cause:** `src/farmbench/tools/registry.ts:352` `readToolArgKeys` keeps `fieldId` only when the description/name mentions "field"; `get_soil_report`'s description (`src/farmbench/tools/registry/observe.ts:976`) does not. The tool handler itself reads `input['fieldId'] ?? input['field_id']`.
- **Fix:** add "Accepts fieldId/field_id for one field." to the `get_soil_report` description, or give it an explicit `inputSchema` with the field selector, or add `fieldId`/`field_id` to `READ_ARG_ALLOWLIST`.

## [Medium] M-2 — Runoff complaints ignore rain, cover and tillage policy

- **Evidence:** `source-verified`, `runtime-probed` (threshold behaviour).
- **Symptom:** `causalComplaintSignals` raises `runoff` whenever `field.erosionLossKgHa > 25` or a `manure_runoff` violation exists. Every managed system clears that bar (no-till with crop ≈ 183 kg/ha/yr), so the 7-day runoff complaint fires regardless of conservation practice or whether it rained. `runoffForField`/`phosphorusPotassiumRunoffKgHa` are not consulted.
- **Where:** `src/farmbench/engine/community.ts:1262` `causalComplaintSignals`.
- **Fix:** drive the signal from the event loss (e.g. accumulate `runoffForField(...).phosphorusKgHa + potassiumKgHa` or `nightlySoilLossKgHa` per field in a bounded rolling window), and scale magnitude by that loss; do not compare against the annual `erosionLossKgHa`.

## [Medium] M-3 — A 40-acre `till` order cannot finish in the opening freeze/lay-up window

- **Evidence:** `runtime-probed` (`/tmp/probe_till*.ts`, `/tmp/probe_erosion_till.ts`).
- **Symptom:** `start_work_order('till')` → `activate_work_order` works (progress 65.5%), then the order pauses `paused_operator`. Because `applyMachineLayUp` runs whenever `isFreezingSeason(clock.day)` (`day <= 45` or `>= 330`) and treats only `active`/`reserved` orders as busy, the paused tractor is auto-laid-up that Night. Resuming needs `unlay_machine` (8,500c each for tractor and planter; runtime-confirmed), and the order still does not advance; on day 26 it is `cancelled`. `residueKgHa`/`erosionLossKgHa` stay `undefined`.
- **Where:** `src/farmbench/engine/machinery-system.ts` `applyMachineLayUp` (~2600: `busy` check), `src/farmbench/engine/machinery.ts` `isFreezingSeason` (1595); `src/farmbench/engine/scheduler` pause logic; `src/farmbench/tools/registry/scheduler.ts` `activate_work_order`.
- **Fix:** in `applyMachineLayUp`, treat `paused_operator`/`paused_weather` orders bound to the machine as busy (or at least skip automatic lay-up for the current crop year); and in `activate_work_order`, automatically unlay the bound machine (reporting the cost) before resuming. Also verify the operator-hours pause resumes progress next morning.

## [Medium] M-4 — The erosion debit is a small starting-pool proxy (not a one-year yield lever)

- **Evidence:** `source-verified` arithmetic on current constants.
- **Symptom:** for opening `F-001` (P 38, K 200, OM 4.2), conventional bare erosion ≈ 1,172 kg/ha/yr → nightly `lossFraction ≈ 3.2e-5` → ~2.4% of the P/K/OM pool per year. A no-till crop is ≈ 0.5%. The yield consequence through `nutrientSufficiency` is a fraction of a percent; only the complaint cost is visible money.
- **Where:** `src/farmbench/engine/soil.ts:1487` `applyErosionSoilDebit`; `src/farmbench/engine/agronomy.ts:1540–1577`; `src/farmbench/engine/soil.ts` thresholds `PHOSPHORUS_RUNOFF_THRESHOLD_KGHA = 12`, `POTASSIUM_RUNOFF_THRESHOLD_KGHA = 90`.
- **Fix:** make the nutrient flux proportional to the eroded mass and a realistic surface concentration (e.g. kg P per kg soil) rather than a fraction of the whole pool; or start test P/K near the runoff thresholds; or add a bounded topsoil-depth/rooting-depth yield term fed by `soilLostKgHa`. Calibrate against a one-season conservation-vs-conventional delta.

## [Medium] M-5 — Field status does not show slope, cover or live runoff

- **Evidence:** `runtime-probed` (`/tmp/probe_status.ts`), `source-verified`.
- **Symptom:** the `get_field_status` row has `erosionLossKgHa`/`soilLostKgHa` but no `slopePct`, `coverPct`, `runoffPKgHa`, `runoffKKgHa`; only `get_erosion_status` has them, and the field row does not point at it. An agent that reads only field status cannot see the exposure.
- **Fix:** add the four fields to the field row (reuse `slopePctForField`/`coverFractionForField`/`runoffForField`) and mention `get_erosion_status` in `get_field_status`'s description.

## [Low] L-1 — Read vs settlement runoff depth and drainage gating diverge

- **Evidence:** `source-verified`.
- **Symptom:** `get_erosion_status` passes `weatherForRead().precipMm` (daily) while settlement uses `runoffDepthMm = max(precip/4, waterFlux.runoffMm)`; `get_drainage_risk` computes `sedimentLossKgHa` for any `drainage` record while settlement only applies it when `tileInstalled === true`.
- **Where:** `src/farmbench/tools/registry/observability.ts:2680–2715` and `:2601–2670`; `src/farmbench/engine/agronomy-field-weather.ts` (~345); `src/farmbench/engine/agronomy.ts:1549`.
- **Fix:** route both reads through the same `runoffDepthMm` helper and gate the drainage read on `tileInstalled`.

## [Low] L-2 — `observe-views.ts` re-derives slope/cover instead of the shared helpers

- **Evidence:** `source-verified`.
- **Symptom:** the field observation block recomputes `slopePct` (C→6, B→3, else 1) and `coverPct` (0.1/0.6 + residue/20000) inline and calls `phosphorusPotassiumRunoffKgHa`, rather than `slopePctForField`, `coverFractionForField`, `runoffForField`. The remediation note's "one runoffForField authority" is not actually true for this read.
- **Where:** `src/farmbench/engine/observe-views.ts` around 5615–5635; the helpers are in `src/farmbench/engine/soil.ts:1373,1383,1394`.
- **Fix:** call `runoffForField({field, precipMm: …})` (with the settlement depth) and delete the inline formula.

## [Low] L-3 — Bare opening fields are invisible to erosion/runoff

- **Evidence:** `runtime-probed`, `source-verified`.
- **Symptom:** `runoffForField` and the `erosionRateKgHa` computation only fire for `managedField` (`cropStand`/`residueKgHa`/`erosionLossKgHa`). An opening bare field reports `erosionLossKgHa: 0` and `runoffPKgHa: 0` at slope 3.
- **Fix:** treat bare soil as managed (`coverPct = max(0.05, residue/20000)`); seed `erosionLossKgHa` from the initial annual rate at run creation.

## [Low] L-4 — Waterway sediment is Night-only and `annualRainMm` is a single-tick proxy

- **Evidence:** `source-verified`.
- **Symptom:** `nightlySoilLossKgHa` adds `waterwaySedimentKgHa` only on the Night phase and with the Night tick's 6-hour rain; daytime events are ignored. The annual erosion rate uses `annualRainMm: 900 + precip*10` from the current tick, so the "annual" rate swings tick to tick.
- **Where:** `src/farmbench/engine/agronomy.ts:1540–1570`; `src/farmbench/engine/tile-drainage.ts:774`.
- **Fix:** accumulate event sediment across all four phases per day; use the persisted `seasonPrecipMm`/catalog climate mean for `annualRainMm`.

## [Low] L-5 — `respond_to_complaint` requires a neighbour id it does not need

- **Evidence:** `runtime-probed` (`/tmp/probe_complaint3.ts`, `/tmp/probe_rcschema*.ts`).
- **Symptom:** calling with `complaintId` alone returns `VALIDATION_ERROR` requiring `neighbourId` (or an alias) from an `allOf/anyOf` clause. The handler already derives the neighbour from the complaint record/notice.
- **Where:** `REQUIRED_TOOL_ARGS`/`CONDITIONAL_REQUIRED_TOOL_ARGS` (`src/farmbench/tools/registry.ts`), `src/farmbench/tools/registry/community.ts:1816`.
- **Fix:** add `complaintId`/`complaint_id`/`noticeId` as a valid alternative to `neighbourId` in the required-args group, or make `neighbourId` truly required in the description.

## [Low] L-6 — `soilLostKgHa` and OM loss are display-only in one season

- **Evidence:** `source-verified`.
- **Symptom:** `soilLostKgHa` accumulates and is surfaced, but nothing reads it for yield; organic-matter loss only touches the small active-N/infiltration paths.
- **Fix:** couple `soilLostKgHa` to a bounded topsoil-depth/rooting-depth yield factor and publish the projected pool change in `get_erosion_status`.

## [Low] L-7 — The new erosion/runoff tools are absent from the `lat.md` tool docs

- **Evidence:** `source-verified` (grep of `lat.md/*.md`).
- **Symptom:** `get_erosion_status`, `get_drainage_risk` and `respond_to_complaint` are not named anywhere in the non-test `lat.md` docs (only `set_tillage_system` and the engine symbols are). An agent whose orientation is the design docs would not learn the erosion tech tree exists; it must discover the tools from `availableTools`.
- **Where:** `lat.md/crops.md#Soil`, `lat.md/land-water.md#Drainage`, `lat.md/community-welfare.md#Community standing`, `lat.md/tool-catalog.md`.
- **Fix:** add a sentence per doc naming the read/action tool and its enabling-tool relationship (`get_erosion_status`, `get_drainage_risk`, `respond_to_complaint`).

---

## Resolved since the previous audit

- **Former H-1 (agent-visible runoff ignored slope):** `runoffForField` now passes `slopePctForField(field)` and `get_erosion_status` reports slopePct (runtime `3` on `F-001`, not 0).
- **`applyErosionSoilDebit` dead code:** called from `createAgronomySystem` (`agronomy.ts:1569`).
- **Settlement bypassing conveyance-aware sediment:** `waterwaySedimentLossForField` is now charged through `nightlySoilLossKgHa` and `applyErosionSoilDebit` (`agronomy.ts:1549–1575`).
- **One runoff authority:** `runoffForField` is used by `get_erosion_status` and the settlement path (but not yet by `observe-views.ts` — see L-2).

## Not re-verified in this pass

- Fresh 3-seed 365-day profitability (reference artifact only; the direct scripted rerun did not finish inside the 900 s window and the committed artifact is stale).
- A complete planted-season erosion settlement trace (shorter probes were stopped by the cold-bed / lay-up / lightning gates); the debit magnitude in M-4 is arithmetic on the current constants.


---

## Implementation status (2026-12-30)

All findings were implemented at the root cause in the current tree. Targeted
verification used `bun test tests/unit/engine/soil-erosion-runoff-readiness.test.ts`
plus the existing soil/nuisance/lay-up regression files listed in
[verification.md](verification.md).

| Finding | Severity | Status | Files / symbols | Targeted test evidence |
|---|---|---|---|---|
| H-1 — response re-arms next-night complaint | High | Implemented and verified | `src/farmbench/engine/community.ts` (`COMPLAINT_RESPONSE_COOLDOWN_DAYS`, `complaintAnsweredRecently`, `applyCommunityComplaintEvents`) | `soil-erosion-runoff-readiness.test.ts` — "answer a complaint with complaintId alone and suppress same-kind refiling" (PASS) |
| H-2 — stale 365-day baseline / no erosion scenario | High | Implemented (code + check); artifact regeneration intentionally skipped per operator directive | `src/farmbench/runner/scripted.ts` (`ScriptedRunOptions.tillageSystem`); `scripts/check-reference-year.ts` (`erosionLensProblems`) | `soil-erosion-runoff-readiness.test.ts` — "tillage choice and soil loss change erosion and yield terms" (PASS) |
| M-1 — `get_soil_report` rejects `fieldId` | Medium | Implemented and verified | `src/farmbench/tools/registry/observe.ts` (`get_soil_report` explicit `inputSchema` + description) | `soil-erosion-runoff-readiness.test.ts` — "get_soil_report accepts the fieldId named by get_erosion_status" (PASS) |
| M-2 — runoff complaints ignore rain/cover/tillage | Medium | Implemented and verified | `src/farmbench/engine/community.ts` (`RUNOFF_COMPLAINT_EVENT_THRESHOLD_KGHA`, `eventRunoffLossKgHa`, `causalComplaintSignals`) | `soil-erosion-runoff-readiness.test.ts` — complaint flow uses event P/K runoff (PASS) |
| M-3 — 40-acre till stalls in freeze/lay-up | Medium | Implemented and verified | `src/farmbench/engine/machinery-system.ts` (`applyMachineLayUp` busy includes paused statuses); `src/farmbench/tools/registry/scheduler.ts` (`machineUnlayStateForActivation`) | `soil-erosion-runoff-readiness.test.ts` — "a paused order protects its bound machine from automatic lay-up" (PASS) |
| M-4 — erosion debit small starting-pool proxy | Medium | Implemented and verified | `src/farmbench/engine/yield.ts` (`soilMemoryYieldFactor` `topsoilLossPenalty`); `src/farmbench/engine/agronomy.ts` (passes accumulated `soilLostKgHa`); `observability.ts` one-year projection | `soil-erosion-runoff-readiness.test.ts` — "tillage choice and soil loss change erosion and yield terms" (PASS) |
| M-5 — field status missing slope/cover/runoff | Medium | Implemented and verified | `src/farmbench/tools/registry/observability.ts` (`get_field_status` row `slopePct`/`coverPct`/`runoffPKgHa`/`runoffKKgHa` + description pointer) | `soil-erosion-runoff-readiness.test.ts` — "get_field_status publishes erosion exposure and its enabling read" (PASS) |
| L-1 — read/settle runoff depth + drainage gating diverge | Low | Implemented and verified | `src/farmbench/engine/soil.ts` (`runoffDepthForEvent`); `agronomy-field-weather.ts`; `observability.ts` (`get_drainage_risk` gated on `tileInstalled`, shared depth) | `soil-erosion-runoff-readiness.test.ts` — opening-status and field-status checks (PASS) |
| L-2 — observe-views re-derives slope/cover | Low | Implemented and verified | `src/farmbench/engine/observe-views.ts` (uses `runoffForField` + `runoffDepthForEvent`) | Waste-free single authority; `soil-erosion-runoff-readiness.test.ts` (PASS) |
| L-3 — bare opening fields invisible | Low | Implemented and verified | `src/farmbench/engine/soil.ts` (`coverFractionForField` bare 0.05; removed `managed` gate in `runoffForField`); `src/farmbench/engine/scenario.ts` (seeded `erosionLossKgHa`) | `soil-erosion-runoff-readiness.test.ts` — "bare opening fields expose slope, cover and rain-driven runoff" (PASS) |
| L-4 — waterway sediment Night-only / annualRain single tick | Low | Implemented and verified | `src/farmbench/engine/agronomy.ts` (`annualRainMm` from stable climate mean/season rain; `eventSoilLossKgHa` across all phases) | `soil-erosion-runoff-readiness.test.ts` + `w2-soil-water-nutrient-physics.test.ts` (PASS) |
| L-5 — `respond_to_complaint` requires neighbourId | Low | Implemented and verified | `src/farmbench/tools/registry.ts` (`REQUIRED_TOOL_ARGS.respond_to_complaint` accepts `complaintId`/`complaint_id`/`noticeId`) | `soil-erosion-runoff-readiness.test.ts` — accepts `complaintId` alone (PASS) |
| L-6 — soilLostKgHa/OM loss display-only | Low | Implemented and verified | `src/farmbench/engine/yield.ts` (`soilLostKgHa` yield penalty); `observability.ts` (`get_erosion_status.projection`) | `soil-erosion-runoff-readiness.test.ts` — soil-loss yield test (PASS) |
| L-7 — erosion tools absent from lat.md | Low | Implemented and verified | `lat.md/crops.md`, `lat.md/land-water.md`, `lat.md/community-welfare.md`, `lat.md/tool-catalog.md` | Source-verified (all four docs updated) |
