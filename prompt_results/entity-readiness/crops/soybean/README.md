# Soybean (`soybean`) - individual-entity readiness audit

- **Entity:** the `soybean` field crop, display name `Soybeans`.
- **Prompt:** `prompts/plan-prompt/crops-03-soybean.md`.
- **Evidence base:** source-only. Every material claim is labelled **source-verified**, **committed-artifact**, **runtime-probed** or **historical**; nothing here is runtime-probed. No fixed-seed run, test suite or model provider was executed. Audit context recorded for a future probe: seed `farmbench`, ruleset `standard`, opening scenario `buildStartingState(catalog)` with one 40-acre field, horizon 365 days.
- **Authoritative source:** current `/workspace/farmer-bench` tree. Prompt citations were re-derived; the `lat` CLI was unavailable and `lat.md/` was read directly.

## Overall verdict

**Partially functional.**

The soybean entity is a real catalog entity and the whole-field loop is genuinely wired: one 10/30 °C, 1,200 C-day catalog row at 140,000 seeds/ac; stress-limited growth with the soybean Ky curve; calibrated harvest moisture and the 0.5 bu/ac-per-point shatter rule; combine-setting loss and grade; nutrient export; the 40 lb/ac legume N credit and +2% rotation quality; Night storage rot; and state-priced sale outlets. But the default opening scenario is zoned, and the zoned crop path bypasses most of that settlement; a second season can crash on a non-unique zone lot id; and the purchased-seed economy is impossible at the published prices.

## Results

**Technical support - partially supported.** All 13 stages have a live implementation on at least one path. The catalog identity, storage system, unsellable-output gates and sale outlets are complete. The crop growth/harvest stage family is only complete on the whole-field path; the zoned path that runs by default in the single mode is a reduced model (GDD-only growth, no moisture/grade/shatter/nutrient/credit settlement) and zone harvest lot ids are not year-unique.

**Economic result - not established.** No fixed-seed 365-day run was performed. Source arithmetic on the 40-acre opening field: ceiling revenue is 40 x 70 bu/ac x 1,150¢ = $32,200, while purchased soybean seed at 140,000 seeds/ac x 1¢ (less the 10% bulk tier) is $50,400 - the seed bill alone is 1.56x the maximum gross revenue. The legacy no-seed fallback charges 10% of gross ($3,220), so it is not representative. Profitability cannot be inferred from the scripted reference or from one seed.

## Stage matrix

| Stage | Verdict | Key evidence |
|---|---|---|
| 01 Identity, catalog and discovery | Fully functional | [stage-01](stage-01-identity-catalog-discovery.md) - catalog row, `CROP_IDS`, both guide/status tools, two soybean programmes |
| 02 Site and soil | Partially functional | [stage-02](stage-02-site-and-soil.md) - whole-field soil/pH/water/rotation live; zone stands get `soilClassMultiplier: 1` and no soil stress |
| 03 Nutrition | Partially functional | [stage-03](stage-03-nutrition.md) - beta uptake, Liebig sufficiency, export and 40 lb credit live; no N-fixation suppression for soybean and no fixed-N exemption at harvest |
| 04 Weather and climate | Partially functional | [stage-04](stage-04-weather-and-climate.md) - Celsius GDD, Ky 0.85/0.5/1.1, heat/hail/frost/disease/EMC/pollination live; zone advance is GDD-only |
| 05 Management practices | Partially functional | [stage-05](stage-05-management-practices.md) - seedbed/down-force/setup/mulch/no-till live whole-field; not in zone planting |
| 06 Planting calendar | Partially functional | [stage-06](stage-06-planting-calendar.md) - calibrated window, 10 °C gate and day-166 void live whole-field; zoned path uses legacy slope and no void |
| 07 Growth and monitoring | Partially functional | [stage-07](stage-07-growth-and-monitoring.md) - `advanceCropStandTick` is the live authority; `advanceStandDayWithClimate` is test-only; zone stands quality=1 |
| 08 Harvest timing | Partially functional | [stage-08](stage-08-harvest-timing.md) - EMC/drydown/shatter/delay live whole-field; zone harvest has null moisture; window advisory for soybean |
| 09 Harvest execution and grading | Partially functional | [stage-09](stage-09-harvest-execution-and-grading.md) - header/combine/grade/lot live; 70 bu/ac ceiling not enforced; zone harvest reduced |
| 10 Sale economics by grade | Partially functional | [stage-10](stage-10-sale-economics.md) - one quote authority, caller prices ignored, all outlets gated; programme crop scope unchecked, high-oleic premium has no composition test |
| 11 Storage | Fully functional | [stage-11](stage-11-storage.md) - wet clock, prep/bait multipliers, mixing, heating, mycotoxin, grade ageing, bin entry, dry-matter-conserving drying |
| 12 Unsellable and failed output | Fully functional | [stage-12](stage-12-unsellable-and-failed-output.md) - severe gate, sample grade, identity gates, 0.8 fallback, zero-pay refusals, replay keys |
| 13 Profit, invariants and repeatability | Partially functional | [stage-13](stage-13-profit-invariants-repeatability.md) - rotation memory durable; second season unsafe on the zoned path; economic result not established |

## Top findings

| ID | Severity | Title | Location |
|---|---|---|---|
| SBA-01 | Critical | Default zoned path bypasses the soybean settlement loop | `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` (`:488-512`); `src/farmbench/engine/crop-zones.ts#advanceZoneTick` (`:653-693`), `#harvestZone` (`:991-1216`); `src/farmbench/engine/scheduler/index.ts:2463-2512` |
| SBA-02 | Critical | Zone harvest lot id is not year-unique and crashes the next season | `src/farmbench/engine/crop-zones.ts:1131`; `src/farmbench/engine/state/invariants.ts:1270-1273` |
| SBA-03 | High | Seed SKU integer-cent floor makes purchased soybean seed cost more than the maximum gross revenue | `src/farmbench/catalog/data/products/seed.json:38`; `src/farmbench/tools/registry-work-order-planting.ts:1029-1048`; `src/farmbench/engine/crop-valuation.ts:26-43` |
| SBA-04 | Medium | Soybean N fixation is never suppressed by high soil N, and harvest exports N as if it were not fixed | `src/farmbench/engine/nutrient-demand.ts:539-549`; `src/farmbench/engine/crop-nutrients.ts:346-351` |
| SBA-05 | Medium | The 70 bu/ac ceiling does not bound the lot | `src/farmbench/engine/yield.ts:11-26`; `src/farmbench/engine/crop-completion.ts:1010-1056` |
| SBA-06 | Medium | `sample_lot` persisted off-type/cleanout/refuge evidence is ignored at settlement | `src/farmbench/tools/registry/markets-specialty.ts:346-348`; `src/farmbench/engine/specialty-contracts.ts:1243-1245` |
| SBA-07 | Medium | Specialty programme crop scope is unchecked and the high-oleic premium is paperwork-only | `src/farmbench/tools/registry/markets-specialty.ts:1095-1121`; `src/farmbench/engine/specialty-contracts.ts:711-777` |
| SBA-08 | Medium | The soybean harvest window is advisory, not enforced, and not labelled advisory | `src/farmbench/tools/registry-work-order-harvest.ts:322-333` |
| SBA-15 | Medium | The scheduler-generated replant order cannot settle | `src/farmbench/tools/registry/scheduler.ts:959-984`; `src/farmbench/engine/crop-completion.ts:788-799` |

The full ranked list with fixes and regression scenarios is in [findings-and-fixes.md](findings-and-fixes.md); method, evidence classes and unverified claims are in [verification.md](verification.md).

## Enhancement pass

- **Original verdict -> enhanced verdict:** Partially functional -> **Partially functional** (no change).
- **Counts:** 15 confirmed / 0 corrected / 0 invalidated / 0 new.
- Every original finding `SBA-01`..`SBA-15` was re-derived from the current tree; none was invalidated. No runtime probe was authorized, so all dispositions are source-verified only. See the summary table at the end of `findings-and-fixes.md`.
