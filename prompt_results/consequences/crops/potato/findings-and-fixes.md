# Findings and fixes — potato

Severity uses the shared consequence contract: **Critical** = state corruption, harness crash, money mint, core-loop blocker; **High** = major missing consequence, exploitable bypass, material compliance or valuation failure; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift. All findings are **source-verified** unless marked; none is runtime-probed.

## Resolved since prior audit

| Prior finding | Status now | Evidence |
|---|---|---|
| Prior F1 — unharvested potato writes no carry-over marker (`UNHARVESTED_HISTORY_MARKERS`, `field-history.ts`) | **Still open**, root cause extended: not only is `potato` absent from the marker table, but no planting row is ever written, so the marker family cannot fire for any crop. Tracking finding: F4. | source-verified `field-history.ts` lines 663–777 |
| Prior F2 — machine-scope enforcement not runtime-verified | **Still open as a runtime fact** (no probe authorized). The source path is now traced: `machineCapabilityVerdict` and `createHarvestWorkOrder` refuse a generic digger for a root crop. Tracked under F8/F9. | source-verified `machine-capability.ts`, `registry-work-order-harvest.ts` |
| Prior F3 — clamp protection cost is a flat constant | **Closed, no defect.** `PROTECT_CLAMP_COST_CENTS` = 1,200 is posted once; a second call returns `PRECONDITION_FAILED` with no posting; the outcome is bounded (+0.1 storability to 0.95, loss never falls). | source-verified `storage.ts#protectClampPaid`, `crop-quality.ts#protectClampLot` |
| Prior Gate 4 claim that `binMixingSpoilageShare` prices a rotten potato lot damaging its cellar neighbours | **Refuted.** Root weight lots are skipped by the only mixing caller; no shared-cellar spread exists. Replaced by F11. | source-verified `market-system.ts` lines 602–611 |
| Prior Gate 8 claim "No 0.8 fallback is authorised for strict crops" | **Half true.** The sale gate does refuse, but the observation and harvest paths still advertise/apply the 0.8 fallback and name a phantom tool. Tracked as F2/F3. | source-verified |

## F1 (High) — Zoned crop path bypasses potato late blight and zoned harvest omits bruise/stone dockage

- **Where:** `src/farmbench/engine/agronomy.ts#createAgronomySystem` (blight block lines 1541–1570; zone loop lines 2123–2170), `src/farmbench/engine/crop-zones.ts#advanceZoneTick` (686) and `#advanceAllZones` (851), `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest` (312) and the zoned lot mint (~661–679), `src/farmbench/engine/observe-alerts.ts` spray-window caller (~1433–1451).
- **Caller chain:** `plant_field` → `createZonedPlantingWorkOrder` → zone commit (`plantZone`) → Night `advanceAllZones` → `harvest_field` → `createZonedHarvestWorkOrder` → `settleZonedHarvest` → lot.
- **Persisted before/after:** before, `field.zones[].cropStand` exists and `field.cropStand` is undefined; after a humid Night, no `field.cropQuality` is written and the zone's daily quality has `pestQuality/waterQuality/nutrientQuality/physicalQuality/managementQuality = 1`. The harvest lot carries no `bruisePct` and no stone dockage.
- **Ledger/NAV effect:** lot value and growing-crop NAV are overstated relative to the whole-field path; no ledger difference (no post).
- **Evidence:** source-verified. Opening zones are unconditional (`scenario.ts#attachRealismZonesToField`, "Realism zones are unconditional"), so this is the primary path on the opening field.
- **Exact fix:** compute the potato blight pressure (and the other whole-field quality inputs) per zone or once per field and pass a `quality` object into `advanceAllZones`; stamp an area-weighted `field.cropQuality` from zone stands so the spray-window alert and harvest overlay read it; in `settleZonedHarvest` apply the same stone dockage (`stoneBruiseDockagePct × stoneDockageSensitivityForCrop('potato')`) and bruise ceiling the whole-field path applies.
- **Negative regression:** on zoned `F-001`, plant potato, force several humid Nights with no spray, then assert `field.cropQuality.blightPressure > 0`, zone `cumulativeQuality < 1`, a `crop:spray_window:potato:F-001` alert exists, and the harvested lot's `bruisePct`/dockage is non-zero on stony ground.
- **Positive regression:** same state with a timely in-window fungicide; assert blight pressure effect is bounded, the lot's cure grade is better than the unsprayed arm, and the ledger posts the spray cost exactly once.

## F2 (High) — Two contract-mode authorities disagree, and observation advertises a sale that is hard-gated

- **Where:** `src/farmbench/engine/timing-curves.ts#contractSaleMode` (1082) vs `#contractSettlementMode` (1102); `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (582) and `#contractSaleRefusal` (118); `src/farmbench/engine/crop-completion-harvest.ts` lines 955–966; `src/farmbench/tools/registry/observability.ts` lines 848–853 and 1974–1978; `src/farmbench/tools/registry-work-order-planting.ts` lines 404–412.
- **Caller chain:** harvest completion → `contractSettlementMode` (0.8 fallback for potato) → lot value; observation → "no hard gate / 0.8x fallback"; sale (`sell_spot`, `sell_direct`, `settle_specialty_contract`, `sell_forage`, limit fills) → `settledLotPriceCents` → `contractSaleMode` → `NO_CONTRACT`.
- **Persisted before/after:** with no open contract, the harvested potato lot's value is stamped at 0.8 × the contract band; the lot then cannot be sold through spot or direct at all (specialty settlement still works only when its own signed specialty contract id is supplied). Signing a marketing contract after harvest does not restore the 20% already lost from the lot value.
- **Ledger/NAV effect:** inventory/NAV 20% lower for unsigned potato even though the observation says it can be sold; no sale posting until a contract exists.
- **Evidence:** source-verified. `CONTRACT_SALE_STRICT_CROPS = {potato, pumpkin}`; `contractSettlementMode` never consults it.
- **Exact fix:** make `contractSettlementMode` strict-aware (return `'no_contract'` for strict crops without a buyer, or have every consumer call `contractSaleMode`), update the observation/prompt text to say potato needs a signed marketing contract, and align the planting warning `no_contract:spot_price_no_premium` with the hard gate.
- **Negative regression:** harvest potato with no contract; assert the observation does **not** publish "no hard gate"/"0.8x fallback", `sell_spot` returns `NO_CONTRACT`, `sell_direct` returns `NO_CONTRACT`, and no cash post exists.
- **Positive regression:** sign `sign_marketing_contract` with a potato channel before harvest; assert the lot keeps the full band and a sale settles once.

## F3 (Medium) — `NO_CONTRACT` recovery names an unregistered tool

- **Where:** `src/farmbench/engine/market-sale-paths.ts#noContractRefusal` (108: `enablingTool: 'sign_forward_contract'`); `src/farmbench/tools/registry/observability.ts` lines 852 and 1977; real tool `sign_marketing_contract` (`markets.ts` line 437).
- **Caller chain:** `settledLotPriceCents` → `refusedSaleDisposal` → `RefusedLotDisposal.enablingTool` returned by `sell_spot`/`sell_direct`; observation `contractSettlement.enablingTool`.
- **Persisted before/after:** none (hint string only).
- **Ledger/NAV effect:** none directly; an agent following the hint gets `UNKNOWN_TOOL`, losing time and possibly the storage window.
- **Evidence:** source-verified. `ENABLING_TOOL_NAME_ALIASES` contains only `get_apiary_status`/`hold_flowers`; `sign_forward_contract` is not registered.
- **Exact fix:** change the hint to `sign_marketing_contract` (both refusal and observation), or add a registered alias; add the sale-refusal hint to the enabling-tool integrity check.
- **Negative regression:** assert every `enablingTool` returned by a potato sale refusal resolves through `providerVisibleTools`; currently `sign_forward_contract` does not.
- **Positive regression:** after the fix the hint resolves and `sign_marketing_contract` with a potato buyer opens the sale.

## F4 (High) — Unharvested potato has no carry-over marker; the marker family has no planting-row writer

- **Where:** `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS` (689), `#withPlantingHistoryQuality` (663, **no caller**), `#hasUnharvestedHistoryMarker` (706), `#unharvestedCarryoverFitnessFactor` (745); `src/farmbench/engine/scheduler/carry-over.ts#carryOverFieldMarkers` (30); `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (845).
- **Caller chain:** plant completion → `unharvestedCarryoverFitnessFactor(field.fieldHistory, crop.id, yearIndex)` → planting fitness. But `fieldHistory` only gains rows from harvest/termination/zone merge, never from planting, so a never-harvested stand leaves no row.
- **Persisted before/after:** before, no history row for the potato crop-year; after an unharvested year and rollover, still no row; `unharvestedHistoryMarkers` is empty and the fitness factor is exactly 1.
- **Ledger/NAV effect:** none directly; the successor escapes the documented carry-over haircut (6% per marker, floor 0.82).
- **Evidence:** source-verified. `lat.md/crops.md` line 102 documents the intended carry-over path.
- **Exact fix:** write a planting row at plant completion through `withPlantingHistoryQuality` (year-keyed, no yield), add `potato: 'unharvested_potato'` to the marker table if the solanaceous successor penalty should be named, and keep the harvested row replacing it.
- **Negative regression:** plant potato, never harvest, roll to year 2, plant a solanaceous successor; assert the unharvested marker exists and planting fitness < 1.
- **Positive regression:** harvest the same field before rollover; assert no unharvested marker, fitness 1, and `potato_plow_due` present.

## F5 (Medium) — Post-harvest grading upgrades a sample potato lot and books a premium

- **Where:** `src/farmbench/engine/postharvest.ts#postharvestProduceGrade` (107), `#processHarvestLot` (500).
- **Caller chain:** `process_harvest_lot` → `processHarvestLot` → `postharvestProduceGrade` → graded lot `grade: 'A'` → `postLedgerEntry` premium (inventory debit / other_income credit).
- **Persisted before/after:** before, lot grade `sample`, storage loss 0, bruise 2; after, graded lot grade `A` with `gradedAtYearIndex/Day`, `gradedShelfLifeDays`, and value +18–22%. The blight-caused sample grade is not represented in the new lot.
- **Ledger/NAV effect:** NAV rises by the premium at processing time; the premium is booked as other income even though the lot may not realize it.
- **Evidence:** source-verified. At catalog values the labour (30¢/min × 0.8 min/kg) plus energy exceeds the premium, so it is an over-restoration, not a profitable mint.
- **Exact fix:** make the graded grade the worst of the source grade (mapped onto the root ladder: sample/US No. 2/US No. 1) and the line grade, refuse a refused/sample lot, and floor the value premium at 0 for a downgraded lot.
- **Negative regression:** run a sample potato lot through `wash_pack`; assert the graded lot is still `sample` (or refused) and no other-income premium is posted.
- **Positive regression:** run a US No. 1 potato lot through `wash_pack`; assert grade `A`, the posted premium equals the inventory debit, and the lot's shelf life is dated.

## F6 (Medium) — `ware_potato` programme has no crop scope and no US No. 1 grade gate

- **Where:** `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` `ware_potato` (943–969), `#specialtyProgrammeAcceptsCrop` (1132), `#specialtyIdentityGates` (1190); `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract` (807, gates at 1091–1118 and premium at 1354).
- **Caller chain:** `sign_specialty_contract` → `file_specialty_document` → `settle_specialty_contract` → `identityPreservedSettlementCents`.
- **Persisted before/after:** a signed `ware_potato` contract and four filed document strings; settlement consumes any crop lot and pays the 25¢/unit premium when gates pass, regardless of lot grade.
- **Ledger/NAV effect:** cash premium posted once; a sample lot earns it.
- **Evidence:** source-verified. `allowedCropIds` is absent; the unit/crop gate runs only for florist/flower lots; `grade_certificate` is a string with no content check; and the contract unit defaults to `bu` while a potato lot is `cwt`, with no unit gate on non-flower lots.
- **Exact fix:** add `allowedCropIds: ['potato']`; require the persisted lot grade to be `US No. 1` for the premium (refuse sample at processor per the outlet matrix); derive the grade certificate from lot grade rather than a caller-filed string.
- **Negative regression:** sign `ware_potato`, settle a corn lot → refused; settle a sample potato lot → no premium, documented price only.
- **Positive regression:** US No. 1 potato lot with documents settles once at commodity + 25¢/unit; a second call returns `ALREADY_SETTLED`.

## F7 (Medium) — Potato outlet refusal matrix is advisory only

- **Where:** `src/farmbench/engine/crop-quality.ts#POTATO_GRADE_OUTLET_ROWS` (2413), `#potatoOutletGradeDecision` (2422), `#cropQualitySaleOverlay` (2453); `src/farmbench/tools/registry/markets-specialty.ts` lines 1590–1597.
- **Caller chain:** `settle_specialty_contract` → `potatoOutletGradeDecision` → `potatoGradeAdvisory` data only; `settledLotPriceCents` never reads it.
- **Persisted before/after:** none; the sample lot settles at 85% of quote.
- **Ledger/NAV effect:** processor receives a sample lot instead of refusing it; cash posts.
- **Evidence:** source-verified; `lat.md/crops.md` line 217 states these are disclosure fields only.
- **Exact fix:** either enforce the matrix at settlement (return `CROP_QUALITY_REFUSED` for `refuse`, apply the documented haircut for `discount`) or remove the refusal rows and rename the helper to an advisory read so the contract is honest.
- **Negative regression:** settle a sample potato lot with `outlet: 'processor'`; assert refusal (or the documented discount) rather than the generic 15% only.
- **Positive regression:** US No. 1 at processor pays the full quote.

## F8 (Medium) — Generic planter is unrestricted for potato

- **Where:** `src/farmbench/engine/scheduler/machine-capability.ts` lines 801–828; `src/farmbench/catalog/data/equipment.json` `potato_planter_4row` (crop_scope `['potato']`) vs `planter_8row`/`planter_16row` (empty scope).
- **Caller chain:** `plant_field` → `activate_work_order`/scheduler → `machineCapabilityVerdict` → planter scope check (empty scope passes).
- **Persisted before/after:** stand created identically with a generic planter; no penalty.
- **Ledger/NAV effect:** the 2,600,000¢ potato planter is economically dominated; no cost or yield difference.
- **Evidence:** source-verified.
- **Exact fix:** for root crops require a scoped planter (mirror the harvest root rule) or stamp a material plate/setup penalty when the planter's `crop_scope` does not cover the crop.
- **Negative regression:** bind `planter_8row` to a potato order → `CROP_SCOPE_MISMATCH` or a priced yield penalty.
- **Positive regression:** bind `potato_planter_4row` → accepted with no penalty.

## F9 (Low) — Harvest bruise inputs `diggerTypeId`/`stoneStatePct` are never supplied

- **Where:** `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` (886–919), `src/farmbench/engine/harvest.ts#harvestToInventory` (865–879); callers `crop-completion-harvest.ts` (~886–900) and `crop-zone-commit.ts` (~418–432) omit both.
- **Caller chain:** harvest completion → `harvestQualityOverlay`/`harvestToInventory`; no caller passes a digger id or stone-state percent, so `overlayBruisePct` is 2–8 and `handlingBruise` is 2.
- **Persisted before/after:** lot `bruisePct` is 2–10 from rock damage/delay only; the "+8 non-potato digger" and stone-state bruise are unreachable.
- **Ledger/NAV effect:** none directly; the intended bruise downgrade cannot fire.
- **Evidence:** source-verified (grep shows only declarations).
- **Exact fix:** pass `diggerTypeId: harvestMachine?.equipmentId` and `stoneStatePct: (field.stoneLoad ?? 0) * …` at both mints, or delete the dead inputs and document that machine scope is the only digger consequence.
- **Negative regression:** if a generic digger is ever bindable, assert bruise ≥ 8 extra and a US No. 2 cap; currently the order is refused, so assert `IMPLEMENT_INCOMPATIBLE` instead.
- **Positive regression:** scoped `potato_harvester_2row` stamps no digger bruise and the stone dockage still applies.

## F10 (High) — Mature unharvested potato is exempt from frost kill and never rots in the ground

- **Where:** `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` (148, skips `mature`), `src/farmbench/engine/phenology.ts#advanceCropStandTick` (729 failed freeze, `#gddForDailyGrowth` 1002), `src/farmbench/engine/crop-valuation.ts#growingCropValueCents` (42).
- **Caller chain:** agronomy Night → kill gates → stand; scoring → growing-crop value.
- **Persisted before/after:** a mature potato stand survives every freezing night with no `frostDamagePct`, no rot state and no yield reduction; `gddAccrued` keeps growing past target; growing NAV stays at full value.
- **Ledger/NAV effect:** holding NAV never writes down an abandoned mature crop; forced NAV only applies the 0.85 growing haircut at scoring.
- **Evidence:** source-verified. Late blight can still lower `cumulativeQuality` (mean over all daily records), so the field is not completely static.
- **Exact fix:** add a post-maturity potato in-ground loss curve keyed to days past the Oct 15 window and freezing nights (bounded rot/frost share persisted on the stand), and write it into `growingCropValueCents`.
- **Negative regression:** leave a mature potato stand past Oct 15 with sub-zero nights; assert a persisted frost/rot share and a lower growing NAV than the timely-harvest arm.
- **Positive regression:** harvest before Oct 15; assert no rot share and full value.

## F11 (Medium) — No shared-cellar rot spread for potato

- **Where:** `src/farmbench/engine/market-system.ts` lines 602–611 (root lots return early), `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare` (1217), `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (1264).
- **Caller chain:** Night market shrink is the only caller of the mixing helper; it skips `isRootWeightUnit`.
- **Persisted before/after:** one lot's `cellarRotPct` rises while a co-stored sound lot's `storageLossPct` is unchanged.
- **Ledger/NAV effect:** total cellar loss is understated when lots are co-stored.
- **Evidence:** source-verified.
- **Exact fix:** in the agronomy storage sweep, add a bounded shared-cellar uplift across root lots sharing `storageStructureId` (for example the max rot share among mates × a small factor), or document that root cellars are modelled as per-lot compartments.
- **Negative regression:** co-store one warm/wet rotten lot and one sound lot; assert the sound lot's loss rises above its solo value.
- **Positive regression:** store the sound lot in a separate structure; assert its loss is unchanged.

## F12 (Medium) — Curing is a stamped number, not a process

- **Where:** `src/farmbench/engine/crop-quality.ts#potatoCureOutcome` (139); `src/farmbench/tools/registry/storage.ts#store_root_crop` (2794–3121).
- **Caller chain:** harvest overlay stamps `curingDays`; storage uses it only as the default clamp hold; no tool or Night step waits for or fails a cure.
- **Persisted before/after:** a lot stored the same day as harvest has no distinct cure state; warm/wet holding is the only failure channel.
- **Ledger/NAV effect:** none distinct.
- **Evidence:** source-verified.
- **Exact fix:** persist a cure window on the lot and price storage/ventilation outside it (rot multiplier until cured), with a `curingCompleteOrdinal` written at Night.
- **Negative regression:** store immediately at 18 °C → higher 30-day loss than the same lot after a 14-day cure at 10–15 °C.
- **Positive regression:** complete the cure then cool to 4–10 °C / 90–95% RH → loss stays in the 1–12% ideal band.

## F13 (Low) — `field.cropQuality` is never cleared after harvest

- **Where:** `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestFieldChanges` (404–473) removes `cropStand` but keeps `cropQuality`; readers `crop-quality.ts#harvestQualityOverlay` (963), `observe-alerts.ts` (1440), `observability.ts` (1112).
- **Caller chain:** harvest completion → field state; later observations/harvest overlay read the stale pressure.
- **Persisted before/after:** after a blighted potato harvest the fallow field still carries `cropQuality = {cropId:'potato', blightPressure}` into the next season.
- **Ledger/NAV effect:** potentially a stale blight penalty on a later potato harvest before the first Night overwrites it; observation shows blight on a fallow field.
- **Evidence:** source-verified.
- **Exact fix:** clear `cropQuality` when the stand is removed (or stamp the crop-year and ignore records from an earlier year).
- **Negative regression:** harvest a blighted potato, then `get_field_status` → no blight pressure on the fallow field.
- **Positive regression:** an active potato stand still reports its nightly pressure.

## F14 (Low) — PVY and blackleg are observation-only

- **Where:** `src/farmbench/engine/pests.ts#PEST_PROFILES` `potato_pvy` (445), `potato_blackleg` (460), `#profileForCropState` (517).
- **Caller chain:** scouting/observation selects provisional profiles only with `includeProvisional`; settlement excludes them unless a persisted profile id exists (it never does for these).
- **Persisted before/after:** no pressure field, no grade, no refusal.
- **Ledger/NAV effect:** none.
- **Evidence:** source-verified; the source comment states the grade effects are not claimed.
- **Exact fix:** either add a persisted pressure channel from the scouting read into the potato harvest overlay, or label them explicitly as observation-only in the crop guide and remove them from settlement-facing profile lists.
- **Negative regression:** scout PVY at high pressure → no malting/grade upgrade or downgrade can be attributed to it.
- **Positive regression:** after wiring, a high persisted PVY pressure lowers the lot value relative to the clean arm.

## F15 (Low) — Blight pressure is a nightly snapshot, not an accumulating epidemic

- **Where:** `src/farmbench/engine/crop-quality.ts#potatoBlightPressure` (65); `src/farmbench/engine/agronomy.ts` lines 1541–1570 (overwrite).
- **Caller chain:** Night agronomy → `fieldCropQuality` overwrites the previous value.
- **Persisted before/after:** a wet week raises pressure; one dry night resets it toward 0. No lesion or inoculum accumulator exists.
- **Ledger/NAV effect:** exposure is not fully priced; a dry night can undo a week of blight risk.
- **Evidence:** source-verified.
- **Exact fix:** persist a bounded running pressure (for example `max(newPressure, prior × 0.9)`) so risk decays instead of resetting.
- **Negative regression:** seven wet nights then one dry night → pressure stays > 0.
- **Positive regression:** a fully dry season stays 0.

## F16 (Low) — Spray-window alert deadline can exceed the legal label window

- **Where:** `src/farmbench/engine/pests.ts#CROP_SPRAY_WINDOWS` potato (1375–1382, ends +14 days after flowering); `src/farmbench/engine/application-constraints.ts#CROP_PROTECTION_LABELS` `fungicide-blight` (753–767, stage window vegetative..flowering).
- **Caller chain:** `cropSprayWindowAlert` → `spray_field` label check.
- **Persisted before/after:** none; the alert can name a `spray_field` deadline on a day the stand is `grain_fill` and the label refuses.
- **Ledger/NAV effect:** none directly; wasted agent rounds.
- **Evidence:** source-verified.
- **Exact fix:** clamp the alert deadline to the stage cutoff and name the alternative (`harvest_field`/sell) after it.
- **Negative regression:** at flowering + 12 with `grain_fill`, the alert must not present `spray_field` as the action.
- **Positive regression:** inside the flowering window the alert fires and the spray is accepted.
