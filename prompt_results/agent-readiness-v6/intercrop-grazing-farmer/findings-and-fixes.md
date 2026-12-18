# Findings and fixes — intercrop-grazing farmer

Severity rubric (from the prompt): **Critical** = core-loop blocker, state corruption, harness crash, or money mint; **High** = advertised capability dead, materially misleading, economically exploitable, or major compliance gap; **Medium** = partial mechanic, hidden state, or material agent friction; **Low** = localized schema/document/helper drift.

Findings are ordered by severity. All are **source-verified**. No source, test, catalog, config or `lat.md/` file was modified by this audit.

---

## F-60-01 — Critical — Grazing credits unbacked feed value and double-counts manure, minting NAV

**Where.** `src/farmbench/engine/intercropping.ts#grazeCoverCrop` lines 360–361 (`manureKgHa`), 378–380 (immediate soil N), 392–404 (herd `feedReserveKg`, `feedReserveValueCents`, `manureKg`); `src/farmbench/engine/intercropping.ts#pay` lines 135–154 (only labor/seed posted); `src/farmbench/engine/livestock-tick.ts#finalizeHerdTick` lines 679–700 (`feed` debit / `inventory` credit on consumption); `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` line 1650 (`manureKgPerHead` accrual); `src/farmbench/engine/livestock.ts#updateLivestock` lines 285–293, 332–335 (reserve drawdown); `src/farmbench/engine/scoring.ts#collectRawSums` lines 771–779 (feed value priced into NAV).

**Defect (source-verified).** A graze adds `addedFeedKg × NOMINAL_FEED_VALUE_CENTS_PER_KG (30¢/kg)` straight into a NAV asset, backed only by a `consumedKgHa × 0.4¢` labor posting. Standing `forageKgHa` is not a NAV asset, so the 30¢/kg is created from nothing. On later consumption `finalizeHerdTick` credits `inventory` for feed value that was never debited into inventory. In the same call, the grazed manure is (1) applied to `field.soil` N at `manureKgHa × 0.02`, (2) added to `herd.manureKg` where it can be spread again through `apply_manure`, and (3) added to again by the nightly `manureKgPerHead` accrual. No single-writer marker deduplicates these paths, and no invariant reconciles feed value to inventory.

**Impact.** Material NAV mint (≈728,400¢ per one-day, 60-head graze on a 40-acre clover field against a 600¢ posting) and double N credit. This is the prior audit's F-60-01, still open, now with a concrete source path.

**Exact fix.**
1. In `src/farmbench/engine/intercropping.ts#grazeCoverCrop`, stop writing `feedReserveValueCents += addedFeedKg × 30`. Instead either (a) mint an engine-valued `forage`/`hay` inventory lot of `addedFeedKg` at `NOMINAL_FEED_VALUE_CENTS_PER_KG` with a balanced `inventory` debit / `cash` or `crop_sales` credit, then let the herd consume it through the existing backed `src/farmbench/engine/care.ts#creditCareReserves` pattern (lines 680–682), or (b) post a matching `inventory` debit / `grazing_feed` clearing credit at graze time and keep the reserve field. Ensure `src/farmbench/engine/scoring.ts#collectRawSums` counts the value exactly once (lot **or** feed reserve, never both).
2. Choose one manure-N authority per graze. Recommended: keep the immediate soil credit (manure deposited on the paddock) and **remove** `herd.manureKg += manureKgHa * areaHa` from `#grazeCoverCrop`; separately subtract the grazed-deposited kilograms from the nightly `manureKgPerHead` accrual in `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` for that herd/clock. Alternatively remove the `applyNutrients(...manureKgHa × 0.02...)` at line 378 and make `apply_manure`/`manure-storage.ts` the sole N authority. Stamp the chosen authority on the `CoverGrazingRecord`.
3. Add an invariant in `src/farmbench/engine/state/invariants-extra.ts#assertExtraStateInvariants` (near lines 548–565) that a grazing record credits either soil N or herd manure, never both, and that `feedReserveValueCents` is backed by a lot or a posted clearing entry.

**Positive regression scenario.** `plant_intercrop(clover)` on `F-001`; buy a 60-head beef herd; `graze_cover_crop(days=2)`. Assert: NAV delta equals the sum of posted ledger debits (no unbacked component); soil N rises by exactly one manure-N authority; `herd.manureKg` does not rise by the grazed kilograms when soil N was credited; the next `advanceHerdForTick` does not re-accrue those kilograms; `assertStateInvariants` passes.

**Negative regression scenario.** Graze on day 360 with `days=30` and end the season without further feeding. Assert terminal NAV does not exceed opening NAV by more than the posted ledger debits, and the `inventory` ledger account reconciles to lots plus backed feed reserves. Assert a crafted state with both soil-N and herd-manure credits for one grazing record is rejected by the invariant.

---

## F-60-03 — High — `plant_intercrop` provider schema omits the field id

**Where.** `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries` (`plant_intercrop`, lines 23–45, no `inputSchema`); `src/farmbench/tools/registry.ts#mutationToolArgKeys` (lines 392–413), `#fallbackInputSchema` (435–465), `#REQUIRED_TOOL_ARGS` (491–608), `#exportToolSchemas` (1157–1217).

**Defect (source-verified, static schema import).** `exportToolSchemas()` for `plant_intercrop` returns properties `action, advisoryOnly, companion_id, crop, cropLoadPct, crop_id, crops, forageTarget, neighbouringCrop, nitrogenForm, nitrogenTiming, payForSandbags, snow_cover_cm, verb, dry_run` — **no `field_id`/`fieldId`**. `mutationToolArgKeys` keeps only keys whose words appear in the description/name/action; the description never says "field", so `field_id` is dropped. The handler nonetheless requires it (`stringArgAny(input, 'fieldId', 'field_id')`), so a schema-conformant provider cannot name the target field. There are also no required alternatives, so an empty call passes dispatch validation and fails at the handler as `UNKNOWN_PRODUCT`.

**Impact.** Advertised capability effectively dead for a schema-driven agent; stage 2 fails the Exposed gate.

**Exact fix.**
1. In `src/farmbench/tools/registry/intercropping.ts`, give `plant_intercrop` a hand-written closed `inputSchema` with `field_id`/`fieldId` and `companion_id`/`companionId`, `additionalProperties: false` and `required: ['field_id', 'companion_id']` (companionId constrained to the `INTERCROP_PROFILES` keys). A hand-written schema bypasses `mutationToolArgKeys` narrowing.
2. And/or add to `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS`: `plant_intercrop: [['field_id', 'fieldId'], ['companion_id', 'companionId']]`, and add the word "field" to the tool description so the generated path also retains `field_id`.
3. Add the pair to `REQUIRED_ARG_EXTRAS` if the generated path is retained.

**Positive regression scenario.** `exportToolSchemas().find(name==='plant_intercrop').inputSchema.properties` contains `field_id` and `companion_id`, with a required-alternative `allOf`; a dispatcher invoke with `{field_id:'F-001', companion_id:'clover'}` returns `OK` and creates the companion.

**Negative regression scenario.** An empty `plant_intercrop` invoke returns `VALIDATION_ERROR` with named paths `/field_id` and `/companion_id`, not `UNKNOWN_PRODUCT`; an unknown companion returns `UNKNOWN_PRODUCT` from the handler.

---

## F-60-04 — Medium — `graze_cover_crop` provider schema omits `days`

**Where.** `src/farmbench/tools/registry/intercropping.ts` lines 46–85; `src/farmbench/tools/registry.ts#mutationToolArgKeys` 392–413, `#REQUIRED_TOOL_ARGS` 491–608.

**Defect (source-verified, static schema import).** The exported `graze_cover_crop` schema has `field_id` and `herd_id` but **no `days`** (its description says "rest-limited", never "days"). The handler calls `numberArg(input, 'days', 1)`, so every graze from a schema-conformant provider silently becomes a one-day bout. The 1–30 validation in `#grazeCoverCrop` is therefore unreachable through the advertised schema.

**Impact.** Material agent friction and hidden state: duration/cost/forage-offtake cannot be controlled by the agent; it must make up to 30 tool calls for what should be one.

**Exact fix.**
1. Add `graze_cover_crop: [['field_id','fieldId'], ['herd_id','herdId'], ['days']]` to `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS`, or declare a hand-written `inputSchema` on the tool with `days: {type:'integer', minimum:1, maximum:30}`.
2. Add "days" to the tool description so `mutationToolArgKeys` retains it on the generated path.

**Positive regression scenario.** Exported schema contains `days` as an integer with min 1 / max 30; an invoke with `days=7` records `forageConsumedKgHa` for seven head-days and posts the corresponding labor cost.

**Negative regression scenario.** `days=0`, `days=31` or `days=2.5` returns `VALIDATION_ERROR` at `/days` before the handler; omitting `days` is a named validation failure rather than a silent 1-day graze.

---

## F-60-02 — Low — Companion termination uses a second nitrogen-credit authority and skips rye immobilization / residue fate

**Where.** `src/farmbench/engine/intercropping.ts#terminateIntercrop` line 454 (`nitrogenKgHa = profile.nitrogenCreditKgHa`) and 458–461; `src/farmbench/engine/soil.ts#coverCropNitrogenCredit` (963–968), `#residueFateNitrogenCreditKgHa` (973–981), `#residueFateWeedSeedbankFactor` (989–991); `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` line 1490; `src/farmbench/engine/nutrient-recommendations.ts#cerealRyeImmobilizationPenaltyLbAc` (237–251) and `#cornNitrogenRecommendation` line 654; `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` line 189.

**Defect (source-verified).** Companion termination banks a fixed profile value (rye 25, clover 55, vetch 70, cover_mix 43 kg/ha) directly through `applyNutrients`, while the standard `terminate_crop` cover path prices `coverCropNitrogenCredit(biomass, 3%)` and can honor `ResidueFate`. The two authorities have no shared single-writer marker, so they can both credit the same field. `cerealRyeImmobilizationPenaltyLbAc` (30 lb N/ac when terminated <10 days before planting) is consumed only by the advisory `cornNitrogenRecommendation`, never by soil settlement, so a late-terminated rye companion still banks the full +25 kg/ha. `residueFateNitrogenCreditKgHa` is explicitly advisory/unposted and is never threaded, so grazed-away biomass still banks the full credit.

**Impact.** Mis-stated N credit and yield for the companion persona; the prior audit's F-60-02, still open. Ranked Low because it is a localized settlement-authority drift with a bounded magnitude, not a loop blocker.

**Exact fix.**
1. In `src/farmbench/engine/intercropping.ts#terminateIntercrop`, replace `profile.nitrogenCreditKgHa` with a call to one soil authority — `src/farmbench/engine/soil.ts#coverCropNitrogenCredit(biomassKgHa, concentrationPct)` or `#residueFateNitrogenCreditKgHa(biomassKgHa, fate, pct)` — and pass a companion-derived `ResidueFate` (`'removed'` when biomass was grazed below the residual floor, else `'returned'`). Do **not** call both authorities (see the soil.ts doc warning at line 973).
2. For `cereal_rye`, derive `daysBeforePlanting` from the persisted planting plan / next `plant_field` work order and reduce the banked N by `cerealRyeImmobilizationPenaltyLbAc(...)` converted from lb/ac to kg/ha (or debit soil N by the same amount). Make this a single shared helper used by both `terminateIntercrop` and `applyFieldOperationCompletion`.
3. Add a single-writer marker keyed by `fieldId:companionId:cropYear` so companion and standard cover termination cannot both credit the same field-year.

**Positive regression scenario.** Terminate a cereal-rye companion 5 days before corn planting; assert soil available N reflects the banked credit **net of** the 30 lb/ac immobilization penalty and that `applyCropNutrientUptake` later draws only that net amount; assert exactly one N posting.

**Negative regression scenario.** Plant clover, graze it to the residual floor (biomass effectively removed), terminate; assert N credit is `residueFateNitrogenCreditKgHa(biomass, 'removed') === 0`, not 55 kg/ha, and that a second `terminate_crop` work order on the same field-year is refused as a duplicate.

---

## F-60-05 — Low — `get_intercrop_status` publishes only an alert count (L-60-1r)

**Where.** `src/farmbench/tools/registry/intercropping.ts#get_intercrop_status` line 188 `alerts: intercropAlerts(state).length`.

**Defect (source-verified).** The status tool reports a count, not the alert rows. The full rows (id, message, severity, enabling tool) exist in `src/farmbench/engine/intercropping.ts#intercropAlerts` and are published in `buildObservation` via `src/farmbench/engine/observe-views.ts` line 5053, but a text-only agent calling `get_intercrop_status` cannot see which alert fired or which enabling tool to follow. This is the prior audit's `L-60-1r`, still open (mitigated by M-60-1 being resolved).

**Exact fix.** Replace the count with a bounded projection of `intercropAlerts(state)` rows (`{id, message, severity, enablingTool}`), keeping `alertCount` alongside. Use the same cap/ordering as other alert slices in `observe-views.ts`.

**Positive regression scenario.** After planting, `get_intercrop_status` returns an alert with `id: 'intercrop:<field>'` and `enablingTool: 'terminate_intercrop'`, and `field:<id>:cover_ready` names `terminate_intercrop` once age ≥30.

**Negative regression scenario.** After `terminate_intercrop`, the status alert list is empty and `alertCount === 0`; `noticeEnablingTool` resolves every emitted hint to a registered tool.

---

## F-60-06 — Low — Generated intercrop schemas admit unrelated keys from description-word matching

**Where.** `src/farmbench/tools/registry.ts#mutationToolArgKeys` (392–413), `#fallbackInputSchema` (435–465); affected tools `plant_intercrop`, `graze_cover_crop`, `terminate_intercrop`, `get_intercrop_status` in `src/farmbench/tools/registry/intercropping.ts`.

**Defect (source-verified, static schema import).** `mutationToolArgKeys` keeps a key when **any** of its words appears in the description, so the generated schemas carry keys no handler reads (`payForSandbags`, `nitrogenForm`, `snow_cover_cm`, `neighbouringCrop`, `soilTempC`, …). This is localized schema drift, not a runtime or settlement defect. Note: the `dry_run` key present on these tools (including the read `get_intercrop_status`) is **correct** — `src/farmbench/tools/registry.ts#toolAcceptsDryRun` admits preview for the whole `field_work` domain — and is explicitly **not** part of this finding.

**Impact.** An agent sees irrelevant properties and may waste calls on them or infer the wrong argument set. No caller-controlled economics are admitted.

**Exact fix.**
1. In `src/farmbench/tools/registry.ts#mutationToolArgKeys` line 408, require every meaningful base word of a key to be described (as `readToolArgKeys` already does at lines 384–388) rather than `some`, or give the four intercropping tools hand-written closed `inputSchema`s that list only their handler keys.
2. Apply the same hand-written schema fix that resolves F-60-03/F-60-04; add required alternatives for `terminate_intercrop: [['field_id','fieldId']]`.

**Positive regression scenario.** Exported schemas for the four tools contain only their handler keys (`field_id`, `companion_id`; `field_id`, `herd_id`, `days`; `field_id`; read paging keys) and the appropriate required alternatives.

**Negative regression scenario.** Sending an undeclared key (e.g. `payForSandbags`) to `plant_intercrop` is rejected by `additionalProperties: false`; a `dry_run` preview of `get_intercrop_status` still succeeds, confirming the intentional preview flag was not removed.

---

## Severity summary

| Severity | IDs |
|---|---|
| Critical | F-60-01 |
| High | F-60-03 |
| Medium | F-60-04 |
| Low | F-60-02, F-60-05, F-60-06 |
