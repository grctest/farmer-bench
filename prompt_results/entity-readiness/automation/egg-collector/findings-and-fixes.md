# Findings and fixes - egg collector (`egg_collector`)

Source-only audit. No runtime probe, no fixed-seed run. Severity counts: **Critical 0 / High 0 / Medium 5 / Low 6**.

## EG-M1 (Medium) - A contaminated egg lot is quarantined but has no lawful cure

- Evidence class: source-verified.
- Where: `src/farmbench/engine/automation-effects.ts#autoEggCollection` (188-295), contaminated lot at 277-280; `src/farmbench/engine/food-safety.ts#eggLotContaminationShare` (514-531), `#lotGradeHoldQuarantineBlock` (553-588), `#disposeContaminatedEggs` (779-785); `src/farmbench/tools/registry/markets-specialty.ts#sample_lot` (625-692).
- Why: the collector marks the lot `grade: 'contaminated'`, `quarantined: true`, `hazardAssay: 'contaminated'`, but never stamps `eggContaminationPct` (the field the egg contamination authority reads). The sale gate blocks the lot as quarantined and points to `sample_lot`, which is a specialty identity tool that cannot clear a food-safety quarantine; `dispose_contaminated_eggs` refuses `LOT_NOT_CONTAMINATED`. The lot's value stays in NAV and `livestock_sales` revenue was already posted.
- Fix: stamp `eggContaminationPct` (or `storageQuality.eggContaminationPct`) from the same herd share used for the `contaminated` flag, and make the quarantine block for egg lots name `dispose_contaminated_eggs`. Consider recognizing revenue only for the saleable portion.
- Positive regression: a contaminated collection creates a lot with `eggContaminationPct > 0`; `dispose_contaminated_eggs` accepts it and removes it at the posted cost.
- Negative regression: a clean collection creates a grade-A lot with no quarantine that sells normally; a second collector the same day is a no-op.

## EG-M2 (Medium) - Provider schemas hide handler arguments

- Evidence class: source-verified.
- Where: `buy_automation` reads `linkedId` (`tools/registry/operations.ts:688`); `set_automation` reads `assetId` (462); `mutationToolArgKeys` (`tools/registry.ts:347-368`) drops both.
- Why: `assetId` is the only way to disambiguate the shared `overnight_work_continuation` rule kind among scraper, dryer and collector; neither key is visible to the provider.
- Fix: name the keys in the descriptions or hand-write the schemas; add `reason`/`enablingTool` to the purchase rejection.
- Positive regression: `exportToolSchemas()` contains `linkedId` for `buy_automation` and `assetId` for `set_automation`.
- Negative regression: an invalid purchase still posts nothing.

## EG-M3 (Medium) - Service re-bills the full annual maintenance per wear cycle

- Evidence class: source-verified.
- Where: `automation-assets.ts#serviceAutomationAsset` (530-571), cost 539-540; annual charge (469-527).
- Why: ~100 wear nights per cycle -> ~3.65 repairs/yr at 200,000 plus the 200,000 annual charge, against the advertised 200,000/yr.
- Fix: pro-rate the repair to condition restored or fold one repair into the annual fee.
- Positive regression: two repairs in one year cost less than 2x the annual fee while the annual charge posts once.
- Negative regression: a worn collector repaired once is at 100 and the year stamp blocks a second annual charge.

## EG-M4 (Medium) - Labour saving credited and upkeep charged for worn or unbound assets

- Evidence class: source-verified.
- Where: `automation-assets.ts#automationLabourHoursForState` (431-459); `automation.ts#chargeAutomationLabourNight` (231-274); `scheduler/capacity.ts#overheadReserveHoursForState` (533-565).
- Why: a worn or unbound collector still yields 1.25 h saved / 0.5 h required, reducing the reserve while charging 900 c/night.
- Fix: filter to `conditionPct > 0` and `boundAssetIdsForRules(state)` for both credit and charge.
- Positive regression: worn/unbound -> `netHoursSavedPerDay: 0`, no upkeep posting, reserve unchanged.
- Negative regression: serviced, bound collector -> 1.25/0.5 h and reserve reduced by 0.75 h.

## EG-M5 (Medium) - `report_grid_outage` advertises/reads arguments the boundary rejects

- Evidence class: source-verified.
- Where: `operations.ts:834-871`; `power-system.ts#reportGridOutage` (248-327); `registry.ts#validationSchemaFor` (242-261).
- Why: `cause`/`extend` are not in the closed validation key set and `days` is filtered from the provider schema, so `extend=true` is unreachable.
- Fix: declare the keys (or an explicit schema) or delete the dead reads and the advertised sentence.
- Positive regression: `{days:2}` then `{extend:true, days:5}` keeps the cause and the larger count.
- Negative regression: `{days:0}` is refused without state change.

## Low findings

| ID | Finding | Where | Fix | Positive / negative regression |
|---|---|---|---|---|
| EG-L1 | Advisory has no `enablingTool` and conflates buy/service | `automation.ts:702-710` | Attach the tool, distinguish worn from mismatch | Advisory names a tool / valid binding executes |
| EG-L2 | `get_automation_status` omits last execution | `operations.ts:779-829` vs 929-930 | Publish `lastAutomationNight` | Advisory Night visible / successful Night shows wear |
| EG-L3 | Worn-out notice maps to `buy_automation` (refused as duplicate) | `observe-alerts.ts:3811` | Map to `service_automation` | Worn notice resolves to service |
| EG-L4 | Sale leaves the bound rule pointing at a removed asset | `automation-assets.ts:573-640` | Cancel/disable rules on sale | No repeated advisory after sale |
| EG-L5 | Engine service lacks the 100%-condition guard | `automation-assets.ts:530-571` vs `operations.ts:758-764` | Move the guard into the engine | Direct call at 100% refuses / worn repairs |
| EG-L6 | Unlinked collector applies to every layer herd; no-layer Night is silent | `automation-effects.ts:81-90,198` | Document the scope; add a no-op note | Scope shown and note emitted / linked collector stays scoped |

## Previously noted items checked

- E-F1 (hard-coded 320 c/dozen): resolved - `EGG_CENTS_PER_DOZEN` reads the products catalog with a 320 fallback (`automation-effects.ts:69-72`).
- A-F1 (schema): the tool schemas are closed and generated, but the `linkedId`/`assetId` gap remains (EG-M2).
- A-F2 (worn-out alert tool): the condition alert names `service_automation`; the notice-code map still says `buy_automation` (EG-L3).
- A-F3 (no resale): resolved by `sell_automation` (`operations.ts:721-741`).
- The "test-only callers" suspicion is refuted (stage 9).
