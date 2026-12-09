# Findings and fixes - soybean entity readiness

Severity rubric: **Critical** = core-loop blocker, state corruption, harness crash or money mint; **High** = advertised capability dead, materially misleading, economically exploitable or a major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

No runtime probe was authorized. Every finding is source-verified or source-derived arithmetic; none claims a runtime outcome.

---

## SBA-01 - Default zoned path bypasses the soybean settlement loop

- **Severity:** Critical
- **Location:** `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` (harvest call at `:488-512`); `src/farmbench/engine/crop-zones.ts#advanceZoneTick` (`:653-693`), `#harvestZone` (`:991-1216`), `#plantZone` (`:466-573`); `src/farmbench/engine/scheduler/index.ts:2463-2512`.
- **What the prompt/code claims:** the entity is simulated end to end - stress-limited growth, harvest moisture/EMC, shatter, combine loss, nutrient export, the 40 lb/ac legume N credit and the +2% rotation quality. The design docs describe zones as the single mode with two opening zones on every field.
- **What current source does:** the opening `F-001` is zoned (`src/farmbench/engine/scenario.ts:726-733`). On a zoned field, a D/E order (plant, harvest, ...) is settled per zone by `applyZoneDECommit`, and the whole-field `applyCropWorkOrderCompletion` is skipped (`scheduler/index.ts:2480-2512`). Zone stands advance through `advanceZoneTick` with quality fixed at 1 (only tMin/tMax and a 0.25 GDD scale are supplied, `agronomy.ts:2099-2113`). Zone harvest calls `harvestZone` with no moisture, no combine settings and no nutrient settlement (`crop-zone-commit.ts:488-512`), mints the lot at the zone reference price (`crop-zones.ts:1127-1155`) and clears the zone (`:1206-1210`). No legume N credit, no wet-holding clock, no shatter, no grade ageing, no contract/insurance factor, no nutrient export.
- **Why it matters:** the soybean mechanics that this audit verifies exist, but the default scenario never runs them. The reduced path is also systematically more favourable (null moisture skips the severe gate, shrink, drying fee and rot; no nutrient export preserves the soil; no shatter or combine loss raises the lot), so it is both unrealistic and economically exploitable.
- **Exact fix:** make the zone D/E commit delegate to the whole-field settlement for the zone's acres rather than a parallel simplified settlement. Concretely: (1) compute harvest moisture, loss and shatter in `applyZoneDECommit` from the zone stand, handling profile and seeded weather and pass them into `harvestZone`; (2) call `settleCropNutrientsAtHarvest` and the legume-credit block for zone harvests; (3) feed water/nutrient/pest/pollination quality into `advanceZoneTick` from the zone soil and the same agronomy inputs the field stand receives. If the intended design is that the whole-field path is authoritative, remove zones from the default opening instead.
- **Positive regression:** plant soybean on a zoned field, force a 20% harvest moisture, harvest one zone and assert the lot carries `moisturePct: 20`, a wet-holding clock, a sample/high-moisture grade, and that the field soil N rises by 40 lb/ac x 1.12085 after harvest. A zone stand under a drought event must have cumulative quality below 1.
- **Negative regression:** a 13% zone harvest keeps US No. 1 with no wet clock; a corn zone harvest banks no soybean credit; replaying the same completed order does not double-credit.

---

## SBA-02 - Zone harvest lot id is not year-unique and crashes the next season

- **Severity:** Critical
- **Location:** `src/farmbench/engine/crop-zones.ts:1131` (`const lotId = \`L-${input.fieldId}-${input.zoneId}-${stand.cropId}${cutNumber === undefined ? '' : \`-cut${cutNumber}\`}\``); uniqueness invariant `src/farmbench/engine/state/invariants.ts:1270-1273`.
- **What the prompt/code claims:** the loop is repeatable across a second season and the invariants survive the year boundary.
- **What current source does:** the zone lot id contains no year or sequence. If a prior-season lot is still in inventory (stored grain is the normal case), the next season's zone harvest appends a second lot with the same id; `assertUnique` throws at the end of the tick (`tick.ts:116-118`), crashing the run. Even if the old lot was sold, `sell_spot` by lot id can target the wrong lot while both exist.
- **Why it matters:** a harness crash and ambiguous lot identity in the second season - a direct failure of the Repeatable and Settled & durable gates.
- **Exact fix:** include the crop year (and any cut/settlement key) in the id, e.g. `L-${fieldId}-${zoneId}-${cropId}-Y${yearIndex}` plus the cut suffix, and allocate it through the persisted high-water sequence used for work orders (`allocateWorkOrderId`) so pruning cannot cause reuse.
- **Positive regression:** harvest soybean in year 0, keep the lot, plant and harvest soybean again in year 1: two distinct lot ids and the tick does not throw.
- **Negative regression:** replaying the same zone completion is idempotent (one lot), and a flower's cut suffix still orders cuts.

---

## SBA-03 - Seed SKU integer-cent floor makes purchased soybean seed cost more than the maximum gross revenue

- **Severity:** High
- **Location:** `src/farmbench/catalog/data/products/seed.json:38` (`seed-soybean`, 1¢ per seed); `src/farmbench/engine/input-market.ts:661-668`, `:751-757`; `src/farmbench/tools/registry-work-order-planting.ts:1029-1048`, `:504-553`; `src/farmbench/engine/crop-valuation.ts:26-43`.
- **What the prompt/code claims:** the agent buys seed and plants at 140,000 seeds/ac; the catalog provenance says the seed price is a provisional floor pending calibration; the catalog lint reports a 10%-of-gross seed cost instead of the floor price (`catalog/economics.ts:89-120`).
- **What current source does:** seed is sold at 1¢/seed. A 40-acre soybean planting needs 5.6M seeds = $56,000 (at best $50,400 with the 10% bulk tier), while the maximum gross revenue at the 70 bu/ac ceiling and 1,150¢/bu is $32,200 and a 45 bu/ac crop earns $20,700. If no seed is bought, the tool charges the provisional 10% of gross ($3,220), so the correct path is ~17x more expensive than the fallback. Opening cash is $100,000 (`scenario.ts:83`), so one field consumes most of it.
- **Why it matters:** the advertised core loop - buy seed, plant, harvest, sell - is economically impossible at any attainable yield, and the fallback masks it. The catalog lint's special case is an admission of the artifact, not a fix.
- **Exact fix:** price seed in a realistic unit (per 1,000 seeds or per bag of ~140,000) so a 140,000 seed/ac rate lands in the normal $40-90/ac band, update `seed.json`, then delete the floor-price special case in `catalog/economics.ts#seedCostCentsPerAcre` so the indicator and the purchase path agree.
- **Positive regression:** buying seed for 40 acres costs no more than ~10% of ceiling gross revenue, and the guide's seed-cost share matches the actual cash debit.
- **Negative regression:** seed lots are still consumed at their booked value exactly once at planting, and a shortage still queues the order with `order_input` recovery.

---

## SBA-04 - Soybean N fixation is never suppressed by high soil N, and harvest exports N as if it were not fixed

- **Severity:** Medium
- **Location:** `src/farmbench/engine/nutrient-demand.ts:522-551` (suppression branch at `:539-549` requires `returnsToOrganicPoolAtTermination`); `src/farmbench/engine/crop-nutrients.ts:346-351` (fixation exemption is alfalfa-only).
- **What the prompt/code claims:** heavy N suppresses nodulation; the legume N credit is agronomically correct; harvest settlement reconciles fixation.
- **What current source does:** `cropNitrogenFixationFraction('soybean', soilN)` always returns 0.6 because only `cover_mix` sets `returnsToOrganicPoolAtTermination`. At harvest, `settleCropNutrientsAtHarvest` subtracts fixation only for alfalfa, so soybean pays the full 0.5 lb N/bu removal even though 60% of its in-season N demand came from fixation. The 40 lb/ac credit is added afterwards.
- **Why it matters:** the "bad practice = heavy N" mechanic is absent for the flagship legume, and the N balance is inconsistent: fixation reduces demand but not export, so the soil is charged twice for the fixed N.
- **Exact fix:** gate the suppression on `includesBiologicalNitrogenFixation === true` (keep `returnsToOrganicPoolAtTermination` for the residue-return rule separately), and in `settleCropNutrientsAtHarvest` scale N export by `1 - cropNitrogenFixationFraction(cropId)` for every fixing crop (alfalfa already evaluates to zero export).
- **Positive regression:** soybean at 200 kg/ha soil N fixes less than at 60 kg/ha; a soybean harvest at low soil N exports less N than the raw removal and the net legume credit stays positive.
- **Negative regression:** corn N export is unchanged, and cover_mix termination credit is unchanged.

---

## SBA-05 - The 70 bu/ac ceiling does not bound the lot

- **Severity:** Medium
- **Location:** `src/farmbench/engine/yield.ts:11-26` (`yieldPotential`); `src/farmbench/engine/crop-completion.ts:1010-1056`.
- **What the prompt/code claims:** a 70 bu/ac ceiling; "the 70 bu/ac ceiling must bound the lot".
- **What current source does:** `catalogMaxYield` is only the base. It is multiplied by the soil-class, planting-fitness, seed-quality and population factors (all <= 1) and then by seedbed (up to 1.08), planter setup (up to 1.03), establishment bonus (up to 1.05) and variety factor. A best-practice soybean stand can reach ~75-80 bu/ac potential, and nothing clamps the realized lot to 70.
- **Why it matters:** the economic ceiling used by every band and by the seed-price comparison is not a real cap; "above the ceiling" yields are possible and the catalog name is misleading.
- **Exact fix:** clamp the final `annualYieldPotentialPerAcre` (and the stand's `yieldPotentialPerAcre`) to `crop.yield_ceiling.quantity` for crops whose catalog unit matches the stand unit, or rename the field to a reference yield and document that it is not a cap.
- **Positive regression:** a max-bonus stand on A+ soil never stores a potential above 70 bu/ac.
- **Negative regression:** a poor stand remains far below 70 and every stress factor still reduces it.

---

## SBA-06 - `sample_lot` persisted off-type/cleanout/refuge evidence is ignored at settlement

- **Severity:** Medium
- **Location:** `src/farmbench/tools/registry/markets-specialty.ts:258-364` (`deriveIdentityRecord`), esp. `:346-348`; gate at `src/farmbench/engine/specialty-contracts.ts:1243-1245`; tool `markets-specialty.ts:625-693`.
- **What the prompt/code claims:** `sample_lot` persists identity evidence so "settlement cannot be gated by caller booleans" and the agent can satisfy the identity gates.
- **What current source does:** settlement re-derives the record and takes `offTypePct` only from the seed lot's `purity`; the `offTypePct` (and cleanout/refuge values) written onto `lot.specialtyIdentity` by `sample_lot` are never read back. A lot whose seed has no purity can never pass the off-type gate, and the sampled evidence is dead state.
- **Why it matters:** an advertised recovery path does not work, and the identity gate can fail for a conforming lot; conversely the persisted sample is not the authority it claims to be.
- **Exact fix:** in `deriveIdentityRecord`, prefer engine-written lot/field evidence (`lot.specialtyIdentity?.offTypePct`, cleanout hours, refuge) when present, keeping caller tool arguments ignored. Keep the seed-purity derivation as the fallback.
- **Positive regression:** a lot with no seed purity, sampled at 1% off-type, passes the off-type gate and settles with the premium.
- **Negative regression:** a caller-supplied `offTypePct` argument is still ignored, and a 10% sampled off-type still fails.

---

## SBA-07 - Specialty programme crop scope is unchecked and the high-oleic premium is paperwork-only

- **Severity:** Medium
- **Location:** `src/farmbench/tools/registry/markets-specialty.ts:1095-1121`; `src/farmbench/engine/specialty-contracts.ts:711-777`, `:1142-1151`; `src/farmbench/engine/crop-completion-harvest.ts:1306-1308`.
- **What the prompt/code claims:** the food-grade/high-oleic programme is an approved, distinct SKU with identity-preservation gates, and a caller label cannot bypass them.
- **What current source does:** `specialtyProgrammeAcceptsCrop` is only consulted for florist programmes or flower lots; the soybean programme rows declare no `allowedCropIds`, so any crop passes the (unrun) scope check. The high-oleic programme requires SKU, isolation, cleanout and off-type documents but no oil or protein evidence, so a commodity soybean lot with the paperwork earns the same 75¢/bu. `field.specialtyIdentity` is written but never cleared, and harvest copies it onto every later lot from that field.
- **Why it matters:** the premium can be claimed without the defining compositional quality, and a stale field label can follow a later crop. The approved-SKU gate still blocks a truly unrelated seed chain, so this is a material compliance gap rather than a mint.
- **Exact fix:** add `allowedCropIds: ['soybean']` to `ip_soybean` and `high_oleic_soybean`, apply `specialtyProgrammeAcceptsCrop` to every programme at settlement (not only florist), clear or year-key `field.specialtyIdentity` on a new planting, and add an `oil_record`/`protein_record` document plus a persisted composition measurement if the high-oleic premium is meant to be compositional.
- **Positive regression:** settling a corn lot against a high-oleic contract is refused with a crop-scope code; a commodity soybean lot without the oil evidence earns no high-oleic premium.
- **Negative regression:** a soybean lot with the programme SKU, recorded isolation, cleanout and off-type sample still earns the 75¢/bu premium.

---

## SBA-08 - The soybean harvest window is advisory, not enforced, and not labelled advisory

- **Severity:** Medium
- **Location:** `src/farmbench/tools/registry-work-order-harvest.ts:322-333`.
- **What the prompt/code claims:** the harvest window is Sep 25 - Nov 15 and early/late harvest carries documented penalties.
- **What current source does:** the hard `OUTSIDE_HARVEST_WINDOW` refusal is applied only to `dry_bean`, `sugar_beet` and year-offset harvests. Soybean (and most other crops) get a non-blocking `outside_catalog_window` warning. The window is published in `get_crop_guide`/`get_field_status`, but nothing states it is advisory.
- **Why it matters:** an agent can harvest soybean weeks outside the documented window; the consequences are priced only indirectly (moisture/shatter/delay). That is a partial mechanic with hidden semantics.
- **Exact fix:** either extend the gate to soybean with an explicit `harvestWindowOverride` for free-will late harvests, or return an explicit `harvestWindowStatus: 'advisory'` plus the priced consequences from the planting/harvest planning helpers and the guide.
- **Positive regression:** a soybean harvest on Oct 20 is admitted; on Dec 1 it is either refused with an override path or returned with an explicit advisory status.
- **Negative regression:** dry bean and sugar beet keep their hard refusal; a within-window harvest is unchanged.

---

## SBA-09 - Prompt citations drift from current source

- **Severity:** Low
- **Location:** the audit prompt (`prompts/plan-prompt/crops-03-soybean.md`) versus `src/farmbench/engine/elevator.ts:251-290`, `src/farmbench/engine/timing-curves.ts:743-...`, `:1161-1172`, `src/farmbench/engine/harvest.ts:1021-1038`, `src/farmbench/engine/phenology.ts:1129`.
- **What the prompt claims:** a "3¢/bu-per-point shrink"; `lodgingLossFactor` consumed at settlement; `moistureDiscountCents` consumed at settlement; `advanceStandDayWithClimate` advances the stand.
- **What current source does:** the shrink is 3 **percent of quantity** per point (`elevator.ts:251-290`), worth ~34.5¢/bu per point at 1,150¢. `lodgingLossFactor` is labelled advisory with no settlement caller; live lodging is `lodgingStressFactor`. `moistureDiscountCents` reaches only the preview (`harvest.ts:1021-1038`, published through field status and logistics), while cash dockage is the elevator scale shrink plus drying fee. `advanceStandDayWithClimate` has no production caller; the live path is `advanceFieldCrop` -> `advanceCropStandTick`.
- **Why it matters:** an auditor following the prompt would test the wrong symbols or believe a preview is cash.
- **Exact fix:** correct the prompt text (3%/point; advisory lodging; preview moisture discount; `advanceCropStandTick`).
- **Positive regression:** the prompt names the live authority for each concept.
- **Negative regression:** no source behavior changes.

---

## SBA-10 - Replant target population contradicts the catalog final stand

- **Severity:** Low
- **Location:** `src/farmbench/engine/timing-curves.ts:528-532` (`REPLANT_TRIGGERS.soybean.targetPlantsPerAcre = 135_000`) versus `src/farmbench/catalog/data/crops/soybean.json` (140,000 x 0.875 = 122,500); used at `src/farmbench/engine/crop-zones.ts:1587-1595`.
- **What the prompt/code claims:** 140,000 seeds/ac with a 0.875 final-stand fraction.
- **What current source does:** the replant baseline assumes 135,000 emerged plants (96.4% of planted), above the catalog final stand, so a correctly established field is modelled as having more plants than the catalog says it should.
- **Why it matters:** replant triggers and crusting loss start from an inconsistent baseline.
- **Exact fix:** derive the target from `seedPopulationForCrop(crop).finalStandSeedsPerAcre` (122,500) and keep the 65,000 threshold.
- **Positive regression:** a full-rate soybean stand starts at 122,500 emerged plants.
- **Negative regression:** a crusted stand below 65,000 before day 161 still triggers replant advice.

---

## SBA-11 - Realized soybean test weight can exceed the catalog 60 lb/bu band

- **Severity:** Low
- **Location:** `src/farmbench/engine/crop-quality.ts:2698-2739` (`grainTestWeightBand`), stored at `src/farmbench/engine/crop-completion-harvest.ts:1274-1279`.
- **What the prompt/code claims:** a 60 lb/bu basis.
- **What current source does:** for grain, `derived = base - 2 + quality x 6` with base 60, so the stored value spans 58-64; a perfect soybean lot stores 64, above the catalog maximum.
- **Why it matters:** a physically impossible test weight is persisted and carried on the lot even though the grade floor is 58.
- **Exact fix:** clamp the derived value to the published band `[published.min, published.max]` (as the sorghum branch already does).
- **Positive regression:** a perfect soybean lot stores exactly 60.
- **Negative regression:** a poor lot still falls below the minimum and earns light test weight.

---

## SBA-12 - `safeStorageMoisture` is named like a value but returns a boolean

- **Severity:** Low
- **Location:** `src/farmbench/engine/drying.ts:93-100`.
- **What the prompt/code claims:** "safe-storage moisture".
- **What current source does:** it returns `moisturePct <= maxMoisturePct` (a predicate).
- **Why it matters:** misleading helper name in a hot path; a caller expecting a number would get a boolean.
- **Exact fix:** rename to `isWithinSafeStorageMoisture` and keep a deprecated alias.
- **Positive regression:** no behavior change; call sites read as predicates.
- **Negative regression:** n/a.

---

## SBA-13 - Elevator drying fee is charged at a provisional 8¢ despite a null catalog value

- **Severity:** Low
- **Location:** `src/farmbench/engine/elevator.ts:30`, `:209-237`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts:520-532`; `src/farmbench/catalog/data/grain-handling.json` soybean `elevator_drying_fee_cents_per_bu_per_point: null`.
- **What the prompt/code claims:** crop-specific drying fees may apply.
- **What current source does:** a null catalog fee resolves to `PROVISIONAL_ELEVATOR_DRYING_CENTS_PER_BU = 8`, so a fee with no published soybean value is charged.
- **Why it matters:** the guide cannot quote the fee from the catalog, and the agent is charged an unpublished rate.
- **Exact fix:** publish a soybean drying fee in the catalog (and a per-crop band), or treat a null fee as zero at the outlet with the provisional used only when a `provisional` flag is set.
- **Positive regression:** a 16% lot at the 13% gate pays the catalog fee per point and the guide quotes the same number.
- **Negative regression:** a 13% lot pays no drying fee.

---

## SBA-14 - Persisted field programme identity is never cleared
- **Severity:** Low
- **Location:** `src/farmbench/tools/registry/markets-specialty.ts:170-186` (`withFieldIdentity` writes only); `src/farmbench/engine/crop-completion-harvest.ts:1306-1308`.
- **What the prompt/code claims:** identity is a per-lot, per-programme fact.
- **What current source does:** once a field carries `specialtyIdentity`, every later harvest lot from that field copies the programme id, and no planting/harvest path clears it.
- **Why it matters:** stale programme identity follows the field into unrelated crops and seasons.
- **Exact fix:** clear `field.specialtyIdentity` when a new crop is planted (or key it by crop-year and require a same-year match in `deriveIdentityRecord`).
- **Positive regression:** year-2 corn after a year-1 high-oleic soybean carries no programme identity.
- **Negative regression:** the same-year soybean lot still carries its programme identity.

---

## SBA-15 - The scheduler-generated replant order cannot settle

- **Severity:** Medium
- **Location:** `src/farmbench/tools/registry/scheduler.ts:959-984` (follow-up order with `seedUnits: 0`, `seedUnit: 'unit'`, `populationFactor: 1`, `replant: true`); rejected at `src/farmbench/engine/crop-completion.ts:788-799`.
- **What the prompt/code claims:** a replant work order rebinds seed, labour and a machine and produces a new stand rather than a notice.
- **What current source does:** the stand-count verification issue creates a follow-up plant order with zero seed and population factor 1. At completion, `applyPlantCompletion` computes `expectedPopulationFactor = min(1, seedUnits / (seedRate.quantity x acres)) = 0` and throws `planting work order ... has inconsistent seed data`; the scheduler records the failure in `settlementFailedReason` (`scheduler/index.ts:138-171`). The order also carries no seed lot or variety, and the scheduler's seed-settlement step only runs when `seedSettlementRequired === true` (`scheduler/index.ts:1326-1386`), which this order does not set.
- **Why it matters:** the recovery path for a thin stand burns a machine pass and never replants; the agent must notice the failure notice and book a fresh planting order manually.
- **Exact fix:** when creating the follow-up order in `scheduler.ts`, copy the prior order's seed terms (`seedUnits` recomputed from the crop rate and acres, `seedUnit`, `seedLotId`, `varietyId`, `seedSettlementRequired`, `seedExpenseCents`) and set `populationFactor` to the same computed value the settlement expects.
- **Positive regression:** after a stand-count issue on a soybean plant order, the `-R` order carries the same seed lot/units and, on completion, produces a new stand with the expected population.
- **Negative regression:** a normal plant order with inconsistent seed data is still rejected, and a non-replant order is unaffected.

---

## Cross-cutting note

SBA-01 and SBA-02 are the two findings that decide the overall verdict: the documented soybean loop is wired on the whole-field path but the default zoned opening runs a reduced, exploitable path, and a second season can crash on a duplicate lot id. SBA-03 makes the purchased-seed economy impossible; the remaining findings are partial mechanics or drift.

## Enhancement pass summary

All 15 original findings were re-derived against the current tree; none was invalidated, superseded or re-graded. No new defect was found in the soybean area beyond what is already reported (the zoned-path findings SBA-01/SBA-02 already cover it).

| ID | Disposition | Re-verified evidence |
|---|---|---|
| SBA-01 | Confirmed | `crop-zone-commit.ts:349-377`, `:488-500`; `crop-zones.ts:1092`, `:1123`, `:1131-1155`; opening zoned at `scenario.ts:726-744` (source-verified) |
| SBA-02 | Confirmed | `crop-zones.ts:1131` has no year/sequence in `lotId` (source-verified) |
| SBA-03 | Confirmed | `seed.json:38-52` still 1¢/seed; the 40-acre seed bill exceeds the ceiling gross (source-verified price, arithmetic carried) |
| SBA-04 | Confirmed | `nutrient-demand.ts:539-549` suppression requires `returnsToOrganicPoolAtTermination`; `crop-nutrients.ts:346-351` exempts only alfalfa (source-verified) |
| SBA-05 | Confirmed | `yield.ts:17-25` has no clamp to the catalog ceiling (source-verified) |
| SBA-06 | Confirmed | `markets-specialty.ts:306`, `:346-348` derive `offTypePct` only from seed purity (source-verified) |
| SBA-07 | Confirmed | crop scope checked only for florist/flower at `markets-specialty.ts:1095-1122`; field identity copied at `crop-completion-harvest.ts:1306-1308` (source-verified) |
| SBA-08 | Confirmed | `registry-work-order-harvest.ts:322-349` hard-gates only dry_bean, sugar_beet or year-offset harvests (source-verified) |
| SBA-09 | Confirmed | `advanceStandDayWithClimate` has no production caller; `lodgingLossFactor` is advisory (`timing-curves.ts:1161-1172`) (source-verified) |
| SBA-10 | Confirmed | `REPLANT_TRIGGERS.soybean.targetPlantsPerAcre = 135_000` (`timing-curves.ts:528-532`) vs catalog 140,000 x 0.875 = 122,500 (source-verified arithmetic) |
| SBA-11 | Confirmed | `grainTestWeightBand` (`crop-quality.ts:2698-2749`) derives 58-64 for soybean and clamps only sorghum (source-verified) |
| SBA-12 | Confirmed | `safeStorageMoisture` returns a boolean (`drying.ts:93-100`) (source-verified) |
| SBA-13 | Confirmed | `PROVISIONAL_ELEVATOR_DRYING_CENTS_PER_BU = 8` (`elevator.ts:30`, used `:237`); soybean catalog fee is null (source-verified) |
| SBA-14 | Confirmed | `withFieldIdentity` only merges (`markets-specialty.ts:184`); no clearing path found, harvest copies it (`crop-completion-harvest.ts:1306-1308`, `:1399-1401`) (source-verified) |
| SBA-15 | Confirmed | scheduler follow-up order has `seedUnits: 0`, `populationFactor: 1` (`scheduler.ts:959-984`) (source-verified) |

Counts: 15 confirmed / 0 corrected / 0 invalidated / 0 new. Evidence classes: source-verified for every disposition; committed-artifact for the catalog rows; runtime-probed: none (no runtime probe was authorized).

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-ZONE-LOTID` - Zone harvest lot ids are year-scoped. Source: `engine/crop-zones.ts`. Test: `tests/unit/engine/enh-zone-lot-id.test.ts`.
- `FIX-ZONED-SETTLE` - Zoned harvest settles moisture/grade/combine/storage/straw/nutrients like whole-field. Source: `engine/crop-zones.ts; engine/crop-zone-commit.ts; engine/crop-completion.ts`. Test: `tests/unit/engine/enh-zoned-harvest-settlement.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
