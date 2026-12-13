# Findings and fixes - auto feeder (`auto_feeder`)

Source-only audit. No runtime probe, no fixed-seed run. Severity counts: **Critical 0 / High 0 / Medium 5 / Low 7**.

## AF-M1 (Medium) - Labour saving credited and labour upkeep charged for worn or unbound assets

- Evidence class: source-verified.
- Where: `src/farmbench/engine/automation-assets.ts#automationLabourHoursForState` (431-459) reduces over every installed asset with no `conditionPct` or enabled-rule filter; `src/farmbench/engine/automation.ts#chargeAutomationLabourNight` (231-274) posts the still-required hours every Night; `src/farmbench/engine/scheduler/capacity.ts#overheadReserveHoursForState` (533-565) subtracts the net saving from the daily reserve.
- Why: a worn-out feeder (condition 0, never returned by `assetForRule`) or a feeder with no enabled rule still yields 1.5 h saved and 0.5 h still required. The farm gains 1.0 h of schedulable reserve and still pays 900 c/night for an asset that cannot run. The existing test `tests/unit/automation-fixes-rules.test.ts` (291-317) enshrines this with an asset that has no link and no rule.
- Fix: compute both figures only from assets with `conditionPct > 0` that are in `boundAssetIdsForRules(state)` (optionally scale by condition), and make `chargeAutomationLabourNight` use the same filtered set.
- Positive regression: worn or unbound feeder -> `netHoursSavedPerDay: 0`, no `AUTOMATION_LABOUR_UPKEEP` posting, reserve unchanged.
- Negative regression: serviced, bound feeder -> 1.5/0.5 h and the reserve reduced by 1.0 h as today.

## AF-M2 (Medium) - Service re-bills the full annual maintenance per wear cycle

- Evidence class: source-verified.
- Where: `src/farmbench/engine/automation-assets.ts#serviceAutomationAsset` (530-571), cost at 539-540; annual charge `#chargeAutomationAnnualMaintenance` (469-527); profile `src/farmbench/engine/automation-profiles.ts:68-78`.
- Why: condition drops one point per working night, so a nightly feeder reaches 0 in ~100 nights and needs ~3.65 repairs a year at 180,000 each, on top of the 180,000 annual charge: ~837,000/year against the advertised 180,000/year. The tool now refuses a 100%-condition repair (`operations.ts:758-764`), but the engine function does not, and the per-cycle price is unchanged.
- Fix: separate the annual fee from the repair price (pro-rate the repair to condition restored, or make one repair per crop year covered by the annual charge).
- Positive regression: two repairs in one year cost less than 2x the annual fee while the annual charge still posts once per asset-year.
- Negative regression: a worn asset repaired once returns to 100 and the year stamp still blocks a second annual charge.

## AF-M3 (Medium) - Provider schemas hide handler arguments for automation tools

- Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/operations.ts#buy_automation` (673-715) reads `linkedId` (688); `#set_automation` (387-522) reads `assetId` (462). The provider schema is narrowed by `src/farmbench/tools/registry.ts#mutationToolArgKeys` (347-368) inside `#fallbackInputSchema` (390-420), which keeps only keys whose words appear in the tool description.
- Why: `buy_automation` for `auto_feeder` fails with a bare `VALIDATION_ERROR` `{kind}` (operations.ts:697-714) when `linkedId` is omitted, and the schema never shows the key. The Night advisory tells the agent to "Call set_automation with assetId" although `assetId` is likewise absent from the schema. Both keys are accepted by the broad validation schema, so the defect is discoverability and error quality, not a hard block.
- Fix: mention `linkedId`/`assetId` in the tool descriptions (or hand-write their `inputSchema`), and include `reason: 'linkedId required for auto_feeder'` plus `enablingTool` in the purchase rejection data.
- Positive regression: `exportToolSchemas()` contains `linkedId` for `buy_automation` and `assetId` for `set_automation`.
- Negative regression: a feeder purchase without `linkedId` still refuses without posting.

## AF-M4 (Medium) - `report_grid_outage` advertises and reads arguments the boundary rejects

- Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/operations.ts#report_grid_outage` (834-872) reads `days` (842-843), `cause` (844) and `extend` (845); description advertises `extend=true` (838-839); `src/farmbench/engine/power-system.ts#reportGridOutage` implements all three (248-327).
- Why: the tool has no hand-written schema, so validation uses the closed domain schema (`src/farmbench/tools/registry.ts#validationSchemaFor`, 242-261). `cause` and `extend` are absent from `ALL_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.json`), so they are rejected as unknown properties; the provider schema filter also drops `days` (only `daysRemaining` survives).
- Fix: add `cause`/`extend` to the declared argument table (or give the tool an explicit `inputSchema`) and mention `days` in the description; alternatively remove the dead handler reads and the advertised sentence.
- Positive regression: `{days: 2}` then `{extend: true, days: 5}` keeps the cause and the larger remaining count.
- Negative regression: `{days: 0}` still returns `VALIDATION_ERROR` with no state change.

## AF-M5 (Medium) - Automatic feeding bypasses feed-safety holds

- Evidence class: source-verified.
- Where: `src/farmbench/engine/automation-effects.ts#autoFeed` (93-180) selects lots only by `productId`/`unit`; gates exist at `src/farmbench/tools/livestock/registry-livestock.ts:564,697`, `src/farmbench/engine/livestock-sale-gate.ts:174-177` and `src/farmbench/engine/livestock-movements.ts:582`, backed by `src/farmbench/engine/livestock-depth.ts#feedSafetyAssay` (467-497) and `#isLotQuarantined` (499-501).
- Why: a lot under a feed-safety hold or assayed contaminated can be fed automatically, defeating `manage_feed_safety` hold/release and the manual feed gate.
- Fix: skip `isLotQuarantined(lot)` and `feedSafetyAssay(lot) === 'contaminated'` lots in `autoFeed`, and emit an `AUTOMATION_FEED_HELD` note with `enablingTool: manage_livestock`.
- Positive regression: a held lot is untouched and the note names the release action.
- Negative regression: a safe lot is drawn normally.

## Low findings

| ID | Finding | Where | Fix | Positive / negative regression |
|---|---|---|---|---|
| AF-L1 | Advisory notice has no `enablingTool`, conflates buy with service, and on a herd mismatch suggests an `assetId` binding that `set_automation` rejects | `src/farmbench/engine/automation.ts:702-710`; `operations.ts:478-484` | Attach `enablingTool`, distinguish worn (service) from herd mismatch (fix `herdId`) | Advisory carries a tool / a valid binding still executes |
| AF-L2 | `get_automation_status` omits the last Night execution | `operations.ts:779-829` vs 929-930 | Publish `lastAutomationNight` | Advisory Night visible in status / successful Night shows a wear delta |
| AF-L3 | `AUTOMATION_NO_FEED` has no enabling tool; zero-head herd returns silently | `automation-effects.ts:108-109, 145-155` | Add `enablingTool`; emit a zero-head note | No-feed note names a tool / fed herd still reports delivery |
| AF-L4 | `AUTOMATION_ASSET_WORN_OUT` notice mapping points at `buy_automation`, which refuses a duplicate | `src/farmbench/engine/observe-alerts.ts:3811`; documented in `lat.md/providers.md` | Map to `service_automation` | Worn notice resolves to service / due notice unchanged |
| AF-L5 | No Night replay marker for the feed draw (the drying effect has one) | `automation-effects.ts:93-180` vs 726-736 | Add a Night-derived once key | Replayed Night draws nothing / fresh Night draws 80 kg for 40 head |
| AF-L6 | Selling leaves a bound rule pointing at the removed asset | `automation-assets.ts:573-640` | Cancel/disable bound rules on sale or emit a `set_automation` notice | No repeated advisory after sale / unrelated rule stays |
| AF-L7 | Engine-level service lacks the 100%-condition guard the tool has | `automation-assets.ts:530-571` vs `operations.ts:758-764` | Move the guard into the engine function | Direct engine call at 100% refuses / worn asset still repairs |

## Previously noted items checked in this run

- The "test-only callers" suspicion for `automationServiceObservation`, `automationAssetConditionAlerts` and `lowGeneratorReserveAlert` is **refuted** (live callers in `operations.ts:818-819,918` and `observe-views.ts:4385,4429`).
- AF-03 (`applied` counts no-op notes as applied): **not reproducible for the feeder**. `executeAutomationAsset` now derives `applied` from `didWork`, which excludes every no-op note code (`AUTOMATION_NO_FEED`, `AUTOMATION_NO_HERD`, ...) (`automation.ts:116-126, 188-222`).
- AF-04 (unbound feeder targets every herd): **not reproducible**. `autoFeed` refuses an empty link with `AUTOMATION_NO_HERD`, and `buyAutomationAsset` refuses to create a feeder without `linkedId` (`automation-effects.ts:94-105`; `automation-assets.ts:157-159`).
- The older "feed-value double count in NAV" note is **resolved**: value now moves with the feed (`automation-effects.ts:128-140`).
