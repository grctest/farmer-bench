# Findings and fixes — rotation-planner farmer (v6 re-audit)

All current findings are **source-verified** from `src/farmbench`. Runtime was **not re-probed** (no fixed-seed dispatcher probe authorized; no tests run). Finding IDs are new (`RP-*`) except where a prior ID is preserved. Prior reports were consulted only after source findings were formed, to preserve IDs and locate leads — never to establish current status.

## Severity summary

| ID | Severity | Title | Prior id |
|---|---|---|---|
| RP-01 | **High** | Rotation acceptance refuses a tight planting only under an explicit strict policy; default is advisory | R-01 (still open) |
| RP-02 | Medium | Public `record_crop_plan` does not forward `amend` | new |
| RP-03 | Medium | Per-field plan id reuse / self-supersede / destructive revision history on repeated filing | new |
| RP-04 | Medium | `rotationDiversityIndex` is readout-only and not exposed through the public tool surface | new |
| RP-05 | Medium | Acre-weighted zone rotation penalty applied twice on zoned fields from season 2; field/zone paths disagree | new |
| RP-06 | Medium | Per-zone crop history hidden from all public read tools; no zone rotation alert | new |
| RP-07 | Low | `rotationPenaltyForZone` has no live caller (dead helper) | R-05 residual |
| RP-08 | Low | `zoneStandPlanterParity` has no live caller (new symbol) | new |
| RP-09 | Low | `amend` absent from declared argument keys of both plan tools | new |

Critical: 0. High: 1. Medium: 5. Low: 3.

---

## RP-01 (High) — rotation acceptance is advisory by default

**Defect.** `rotationAcceptance` (`src/farmbench/engine/field-history.ts#rotationAcceptance`, lines 149–210) returns `accepted:true` with a `penaltyFactor` whenever `input.policy !== 'strict'` (line 201). The only public refusal path is the whole-field planting handler at `src/farmbench/tools/registry-work-order-planting.ts:1509–1536`, which runs the strict verdict only when `strictPolicyFromInput` returns `'strict'`; that helper defaults to `'advisory'` (`registry-work-orders.ts#strictPolicyFromInput`, line 142). The zoned planting handler (line 2112) never runs the strict verdict at all. A rotation architect's default tight/back-to-back sequence is warned (`rotation_interval_short:`) and priced but never refused, and the advertised gate is inert unless a caller opts in — which no provider-facing schema advertises as required.

**Exact fix.** In `field-history.ts#rotationAcceptance`, change the default gating so a published non-zero interval shortfall or consecutive host-crop history yields `accepted:false`/`code:'ROTATION_REJECTED'` with `enablingTool:'plant_field'` when `policy` is `undefined`, keeping `policy:'advisory'` as the explicit free-will opt-in. In `registry-work-order-planting.ts#createPlantingWorkOrder`/`createZonedPlantingWorkOrder`, call `rotationAcceptance` with the resolved policy for **both** whole-field and zoned paths and treat `!accepted` as a rejection with unchanged state. Add `rotationPolicy` to the exported `plant_field`/zoned-plant schema with its default documented.

**Positive regression.** Back-to-back potato (interval 3, yearsSince 0) planted with no policy arg → `ROTATION_REJECTED`, state unchanged, `advice` names the 3-year interval and `enablingTool:'plant_field'`; zoned tight planting behaves identically.

**Negative regression.** Potato after a 3-year diverse interval, or `rotationPolicy:'advisory'` with an explicit override → planting accepted, `penaltyFactor` 1, and only the advisory readout (no rejection).

---

## RP-02 (Medium) — public `record_crop_plan` drops `amend`

**Defect.** `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` handler for `record_crop_plan` (lines 1809–1829) constructs the `CropPlanInput` without an `amend` key, so `src/farmbench/engine/crop-plan.ts#recordCropPlan`'s `plan.amend === true` precondition branch (327–329) is unreachable from the public surface. `record_farm_plan` forwards `amend` correctly (`src/farmbench/tools/registry/farm-plan.ts:46`), so the two planning surfaces disagree.

**Exact fix.** In `field-work.ts#record_crop_plan`'s `invoke`, add `amend: input['amend'] === true` to the input object passed to `recordCropPlan`, mirroring `farm-plan.ts:46`; update the tool description to advertise re-baselining. Add `amend` to `TOOL_ARG_KEYS_BY_NAME.record_crop_plan` (see RP-09).

**Positive regression.** `record_crop_plan` with `amend:true` on a field with no current-year plan returns `PRECONDITION_FAILED`; with a prior plan it returns a revised plan with `revision` incremented and `supersedes` set.

**Negative regression.** `record_crop_plan` with a first filing and no `amend` succeeds; an `amend:true` call cannot silently create a first plan.

---

## RP-03 (Medium) — crop-plan id reuse and destructive revision history

**Defect.** `src/farmbench/engine/crop-plan.ts#recordCropPlan` (lines 321–364) computes `retained = plans.filter(c => c !== prior)` and `id = CROPPLAN-${year}-${plans.length+1}` from the pre-removal `plans` array. On a second re-filing of the same field+year the array length is unchanged, so the id repeats (`CROPPLAN-y-2`) and `supersedes` is set to that same id (self-reference), while the prior revision is deleted. `assertCropAnimalCareState` (`invariants-extra.ts:466–484`) checks uniqueness only within the one-element array, so no crash, but plan identity is non-unique across revisions and the supersession trail is lost. `recordFarmPlan` keeps all revisions and grows ids monotonically.

**Exact fix.** In `crop-plan.ts#recordCropPlan`, allocate the id from a persisted high-water sequence (e.g. `MAX(existing numeric suffixes)+1` over all retained plans) rather than `plans.length+1`, and stop deleting `prior` — retain the superseded revision (as `farm-plan.ts` does) and have `latestCropPlan` filter superseded ids like `latestFarmPlan` (`farm-plan.ts#latestFarmPlan`). Add an invariant in `assertCropAnimalCareState` that `supersedes !== plan.id` and that ids are unique across all retained revisions.

**Positive regression.** Three consecutive re-filings on one field yield ids `CROPPLAN-y-1/-2/-3`, each `supersedes` naming a distinct earlier id, all three persisted; `get_field_budget` returns the highest-revision non-superseded plan.

**Negative regression.** A repeated filing cannot produce a duplicate id or a self-referencing `supersedes`; the invariant passes on every tick.

---

## RP-04 (Medium) — diversity is readout-only and not in the public tool surface

**Defect.** `src/farmbench/engine/field-history.ts#rotationDiversityIndex` (214) and `#rotationDiversityAdvisory` (235) have no live caller in `src/farmbench/tools/**`; the only consumers are `public/engine.ts`/`engine-production.ts` (re-export), `api-manifest.json`, and a private dashboard projection `src/_elysia/app/src/sessions/observation.ts:4696`. No settlement path multiplies the index into quality/yield/NAV. For a persona whose edge is diversity, the advertised metric is invisible to the agent and pays nothing.

**Exact fix.** Either (a) expose the advisory through a registered read tool — add `rotationDiversityAdvisory` to `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` (e.g. a `diversity` block on `get_field_status` keyed by `fieldId`) — or (b) if the intent is explicitly non-economic, mark the index `advisoryOnly:true` in `lat.md/crops.md` and in the tool description and stop advertising it as a strategy lever. If a real economic edge is intended, thread the index into `refinedRotationQualityFactor` **once** (not on top of the existing consecutive/pathogen terms) with a published bound.

**Positive regression.** `get_field_status(fieldId)` returns a diversity advisory with `seasons`, `distinctCrops`, `diversityIndex` and `basis`; a monoculture scores 0 and an all-distinct four-season sequence scores 1.

**Negative regression.** An empty history returns `basis:'empty-history'` with no index; the index still never changes cash or NAV unless the economic option is chosen.

---

## RP-05 (Medium) — zone rotation penalty applied twice from season 2

**Defect.** `src/farmbench/engine/field-history.ts#zonedRotationPenaltyFactor` (Z, lines 538–561) is multiplied into daily `managementQuality` at `src/farmbench/engine/agronomy.ts:2042` (R-05 remedy, confirmed live) **and** into `seedQuality` at planting via `plantingRotationQuality` (`field-history.ts:647`, called at `registry-work-order-planting.ts:1537` and `:2112`) on zoned fields whose `zoneHistories` is populated from harvest (`crop-zone-commit.ts#mirrorHarvestZoneHistories:251`). Since `biologicalYield = yieldPotential(×Z) × dailyQualityProduct(×Z×refined)`, Z is squared from the second season on. Zone-less fields instead apply `rotationAcceptance.penaltyFactor` at planting and `refinedRotationQualityFactor` (Z=1) daily, so the field and zone paths disagree. Source-derived arithmetic; runtime not re-probed.

**Exact fix.** Pick one live stage for the acre-weighted zone penalty. Preferred: keep it in the daily `managementQuality` path (`agronomy.ts:2042`) and remove the zoned branch from `plantingRotationQuality` (`field-history.ts:643–648`) so zoned planting uses the same field-level `rotationAcceptance × legumeCredit` as whole-field planting; or, if planting-time is authoritative, drop `zonedRotationPenaltyFactor` from `agronomy.ts:2035–2053` for fields carrying zone stands. Add a comment at both sites naming the single owner and add a parity assertion that a homogeneous-zone field and an equivalent zone-less field receive the same total rotation factor.

**Positive regression.** A zoned field with a tight 2-season history and a homogeneous zone-less field with the same history receive the same total rotation multiplier; the zoned factor is applied exactly once.

**Negative regression.** A clean 3-year rotation on a zoned field yields factor 1 at both planting and daily quality; no Z² haircut on second-season plantings.

---

## RP-06 (Medium) — per-zone crop history hidden from public reads

**Defect.** `field.zoneHistories` / per-zone `priorCropHistory` (populated at `crop-zone-commit.ts:251`, seeded at `field-zones.ts:502`) is read by `zonedRotationPenaltyFactor` and `plantingRotationQuality` but no registered tool projects it: `get_field_status` exposes only merged `fieldHistory` (`observability.ts:1115`), `get_zone_detail` exposes soil/stand/prescription/progress, and `src/farmbench/engine/zone-observability.ts#buildZoneAlerts` has no rotation/history alert. The rotation architect is priced on per-zone history it cannot read.

**Exact fix.** Add a per-zone history block to `src/farmbench/tools/registry/observability.ts#get_zone_detail` (rows from `historyForFieldZone(field.zoneHistories, zoneId)` with `cropId`, `yearIndex`, optional `yieldPerAcre`, bounded to 4) and add a rotation prerequisite alert in `zone-observability.ts#buildZoneAlerts` naming `plant_field` as the enabling tool when a planned crop violates its zone's interval.

**Positive regression.** `get_zone_detail(fieldId, zoneId)` returns the zone's last four crop entries and a rotation alert before a tight zone planting.

**Negative regression.** A zone with no history returns an empty series and no alert; standard/zone-less fields unchanged.

---

## RP-07 (Low) — `rotationPenaltyForZone` has no live caller

**Defect.** `src/farmbench/engine/crop-zones.ts#rotationPenaltyForZone` (1509–1528) delegates to `rotationAcceptance` but is referenced only at its definition (grep across `src/farmbench`: 1 match). It is a dead helper from the R-05 residual set.

**Exact fix.** Wire it into the zoned planting handler in place of the duplicate `rotationAcceptance` logic (e.g. call `rotationPenaltyForZone(zone, cropId, year)` when composing zoned `seedQuality`), or delete it and consolidate on `field-history.ts#rotationPenaltyForFieldZone`. Keep one owner.

**Positive regression.** A zone-scoped planting reads its penalty through the helper and the result is visible in the work-order effect data.

**Negative regression.** Removing the helper leaves no orphaned import and no change to standard (zone-less) settlement.

---

## RP-08 (Low) — `zoneStandPlanterParity` has no live caller

**Defect.** New symbol `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity` (603–625) compares a zoned stand's `targetPlantsPerAcre`/`planterDepthIn`/`downForcePsi` to expected values but is referenced only at its definition (grep across `src/farmbench`: 1 match). Advertised as a new/relevant symbol in the prompt's implementation notes, it has no production caller.

**Exact fix.** Call it from `src/farmbench/engine/crop-zone-commit.ts` after a zone plant D/E commit to stamp a parity flag on the zone stand, and surface that flag through `get_zone_detail`; or delete the helper if no parity disclosure is intended.

**Positive regression.** A zone planted with expected population/depth/downforce reports parity `true`; a mismatch reports `false` with the differing fields.

**Negative regression.** Zone-less plantings and fields without planter settings stay byte-identical.

---

## RP-09 (Low) — `amend` absent from declared argument keys of both plan tools

**Defect.** `src/farmbench/tools/input-schema-fallbacks.json#tools.record_crop_plan` and `#tools.record_farm_plan` do not list `amend` (though `amend` exists in the global `all` set). `record_farm_plan`'s description tells agents to pass `amend:true` and its handler reads it, while `record_crop_plan`'s handler ignores it (RP-02). Generated validation admits undeclared keys (`additionalProperties:true`, `unsupportedToolArgs` skips undeclared keys), so the capability works silently but is not advertised.

**Exact fix.** Add `amend` to both tools' key sets in `input-schema-fallbacks.json` (and any generated schema snapshot), and ensure the exported `plant_field`-independent plan schemas show `amend` as a boolean for `record_crop_plan` and `record_farm_plan`.

**Positive regression.** `exportToolSchemas()` shows `amend` for both plan tools; a provider can discover and pass it.

**Negative regression.** Calls omitting `amend` validate identically to today; no state-hash change for default runs.

---

## Resolved since prior audit (checked against current source; not re-opened)

- **R-02 — RESOLVED.** The live harvest call passes rotation context: `src/farmbench/engine/crop-completion-harvest.ts:824–829` calls `harvestedYield(..., { fieldHistory: field.fieldHistory, cropId: crop.id })`. `yield.ts#harvestedYield` applies `continuousCornFactorForHistory` only with that context. Source-verified on current source.
- **R-05 — RESOLVED (its zoned-penalty caller).** `zonedRotationPenaltyFactor` has a live daily caller at `src/farmbench/engine/agronomy.ts:2042` inside `managementQuality`, so the acre-weighted zone penalty reaches daily quality. Source-verified. Residual `rotationPenaltyForZone` remains dead (RP-07), and `plantingRotationQuality` is in fact **live** at the planting handlers (`registry-work-order-planting.ts:1537`, `:2112`) feeding `seedQuality → yieldPotential` — a source-verified correction to the prior "advisory-only" characterization; R-05 is not re-opened.
- **R-01 — STILL OPEN.** Confirmed as RP-01 at current owners `field-history.ts#rotationAcceptance:201` and `registry-work-order-planting.ts:1509–1536`, with default policy from `registry-work-orders.ts#strictPolicyFromInput:142`.

No runtime behavior was re-probed; resolved items are confirmed by static file/symbol evidence only.
