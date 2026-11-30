# OPEN findings remediation inventory — entity readiness (EC2)
Scope: 86 result folders under `prompt_results/entity-readiness/` (land 10, pests 9, inputs 9, infrastructure 9, water 7, processing 7, manure 6, wildlife 5, sensor 5, perennial 5, competitors 4, weeds 3, input 3, infra 2, logistics 1, information 1).
- Raw OPEN findings extracted (resolved/now-fixed/verified/not-a-finding/evidence-chain sections excluded): **276** across **86** folders.
- Unique root-cause clusters after aggressive dedup: **76**.
- CONFIRMED-OPEN clusters: **38**.
- ALREADY-FIXED clusters: **8**.
- NEEDS-VERIFICATION clusters: **30**.

Status legend: CONFIRMED-OPEN = gap present in current `src/`; ALREADY-FIXED = current source already implements the report fix; NEEDS-VERIFICATION = doc/prompt claim or probe-only evidence not source-verified this pass. DOC-ONLY = fix is a prompt/doc correction, not a code change.

## Recurring root-cause clusters

| Rank | Root cause | Raw findings | Folders | Status |
| --- | --- | ---: | ---: | --- |
| 1 | EC2-079 No authorized fixed-seed dispatcher probe for entity economics | 35 | 35 | NEEDS-VERIFICATION |
| 2 | EC2-015 Pest degree-day band advisory-only in settlement path | 9 | 9 | CONFIRMED-OPEN |
| 3 | EC2-003 Per-zone crop history not refreshed at harvest; zoneHistoryContributions discarded | 8 | 8 | CONFIRMED-OPEN |
| 4 | EC2-004 History series lack invariant/dedup coverage; helpers unwired | 8 | 8 | CONFIRMED-OPEN |
| 5 | EC2-019 Alert enabling-tool / helper name drift in prose | 8 | 8 | NEEDS-VERIFICATION |
| 6 | EC2-031 Infrastructure observation projection omits assets array | 8 | 8 | CONFIRMED-OPEN |
| 7 | EC2-005 Module-private constants cited as public symbols | 7 | 7 | CONFIRMED-OPEN |
| 8 | EC2-002 History dedup helpers have no production caller | 7 | 7 | CONFIRMED-OPEN |
| 9 | EC2-043 Packaged shelf-life bonus not admitted by tool schema | 7 | 7 | CONFIRMED-OPEN |
| 10 | EC2-045 No field-scout read of manure storage/windrow state | 7 | 7 | NEEDS-VERIFICATION |

Source files needing change (highest leverage first): `engine/crop-zone-commit.ts`, `engine/field-history.ts`, `engine/state/invariants-extra.ts`, `engine/state/invariants.ts`, `engine/agronomy.ts`, `engine/observe-views.ts`, `tools/input-schema-fallbacks.ts`, `tools/registry/water.ts`, `tools/registry/field-work.ts`, `tools/registry/manure-storage.ts`, `engine/farm-security.ts`, `engine/info-sensors.ts`, `engine/application-constraints.ts`, `engine/machinery.ts`, `engine/soil-amendments.ts`, `tools/registry/livestock.ts`, plus `prompts/plan-prompt/*` and `lat.md/*` for DOC-ONLY items.

## Findings

### EC2-010 — Partial-acre enrollment scales crop development (Medium)
- Status: CONFIRMED-OPEN — `agronomy.ts:812` multiplies the development factor by croppable/total acres.
- Source: - **Symbol targets:** `engine/agronomy.ts:737`/`#cropFullyCommittedForField`/`:821`/`:1538`; `engine/land-enterprises.ts#croppingAcresForLandEnterprise`; `engine/zone-fanout.ts` plant/harvest fan-out.
- Report fix: In `agronomy.ts`, scope per-field crop development (and the plant/harvest fan-out) to the unenrolled acreage — e.g. carry `croppingAcresForLandEnterprise(field)` as the stand's acreage and gate any plant/harvest order whose requested acres exceed it — instead of a blanket development multiplier.
- Recommendation: Use `croppingAcresForLandEnterprise(field)` as the stand acreage and reject plant/harvest orders exceeding it; remove the blanket multiplier.
- Also seen in: land/conservation-easement (C-02) (raw findings: 1)

### EC2-011 — Annual payment booked at enrollment, not on payout day (Low)
- Status: CONFIRMED-OPEN — `enrollLandEnterprise` posts payment synchronously; Night has no payout day.
- Source: - **Symbol targets:** `engine/land-enterprises.ts#LAND_ENTERPRISES`/`#enrollLandEnterprise`/`#advanceLandEnterpriseNight`/`#publishedLandEnterpriseBands`; `lat.md/land-water.md#Reconsidered land enterprises`.
- Report fix: Either add a published `paymentDueDay` to `LAND_ENTERPRISES` and post the annual amount once in `advanceLandEnterpriseNight` on that day (with an idempotency stamp), or document enrollment-time booking as the authoritative settlement in `lat.md/land-water.md` and the audit prompt.
- Recommendation: Add published `paymentDueDay` and idempotent Night posting, or DOC-ONLY declare enrollment-time booking authoritative.
- Also seen in: land/conservation-easement (C-01) (raw findings: 1)

### EC2-005 — Module-private constants cited as public symbols (Low)
- Status: CONFIRMED-OPEN — `SOIL_QUALITY_CENTS_PER_ACRE` and `AUCTION_CAP_RATE` remain non-exported `const`s.
- Source: - **Symbol targets:** `engine/scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE; engine/lease-engine.ts#AUCTION_CAP_RATE/#SOIL_RENT_MULTIPLIER/#COMMODITY_CYCLE_MIN`
- Report fix: Export the constants or label them internal in the implementation map.
- Recommendation: DOC-ONLY — export the constants or label them internal in the implementation map.
- Also seen in: land/crp-ready-strip-35 (L-01); land/dads-place-240 (L-01); land/field-zones (L-01); land/hill-quarter-160 (L-01); land/home-place-40 (L-01); land/irrigated-120 (L-01); land/river-bottom-80 (L-01) (raw findings: 7)

### EC2-006 — Land-rights quotes advisory, not settlement (Medium)
- Status: CONFIRMED-OPEN — `landRightsAdvisory` computes quotes with no ledger posting; docs do not label them advisory.
- Source: - **Symbol targets:** `tools/registry/observability.ts#get_field_status; engine/parcel-transfers.ts#drainageAssessmentCents/#seedProductionContractCents/#practicePremiumCentsPerAcre`
- Report fix: Wire the quotes into a priced settlement (e.g. tile-install Night assessment) or label them explicitly advisory in the design docs.
- Recommendation: Wire `landRightsAdvisory` quotes into a priced Night settlement, or DOC-ONLY label them advisory.
- Also seen in: land/crp-ready-strip-35 (L-02); land/dads-place-240 (L-02); land/hill-quarter-160 (L-02); land/home-place-40 (L-02); land/irrigated-120 (L-02); land/river-bottom-80 (L-02) (raw findings: 6)

### EC2-008 — Parcel-attributable profit not established (Low)
- Status: NEEDS-VERIFICATION — No dated parcel-attributable probe artifact in scope.
- Source: - **Symbol targets:** `docs/reference/scripted-year-baseline.json (committed-artifact); engine/scoring.ts#computeNav`
- Report fix: Add a dated probe artifact with explicit parcel attribution; keep it separate from the whole-farm reference.
- Recommendation: DOC-ONLY — add a dated parcel-attributed probe artifact; no source change.
- Also seen in: land/crp-ready-strip-35 (L-03); land/dads-place-240 (L-03); land/hill-quarter-160 (L-03); land/home-place-40 (L-03); land/irrigated-120 (L-03); land/river-bottom-80 (L-03) (raw findings: 6)

### EC2-003 — Per-zone crop history not refreshed at harvest; zoneHistoryContributions discarded (Medium)
- Status: CONFIRMED-OPEN — `zoneHistoryContributions` is returned by `harvestZone` but has no consumer; `withFieldZoneHistories` is only called from `field-zones.ts#commitZonePlan`.
- Source: - **Symbol targets:** `engine/crop-zones.ts#harvestZone#zoneHistoryContributions; engine/crop-zone-commit.ts#writeZones; engine/field-history.ts#withFieldZoneHistories; engine/agronomy.ts#zonedRotationPenaltyFactor`
- Report fix: Consume `zoneHistoryContributions` in `writeZones` via `withFieldZoneHistories`, keeping zone-less standard fields bit-identical.
- Recommendation: Call `withFieldZoneHistories(next, zoneHistoryContributions)` in the `applyZoneDECommit` harvest branch before `writeZones`.
- Also seen in: land/crp-ready-strip-35 (L-04); land/dads-place-240 (L-04); land/field-rotation-history (F-04); land/field-zones (L-04); land/hill-quarter-160 (L-04); land/home-place-40 (L-04); land/irrigated-120 (L-04); land/river-bottom-80 (L-04) (raw findings: 8)

### EC2-002 — History dedup helpers have no production caller (Low)
- Status: CONFIRMED-OPEN — `withFieldHistoryOncePerCropYear`, `withPlantingHistoryQuality`, `rotationPenaltyForZone` have no production callers.
- Source: - **Symbol targets:** `engine/field-history.ts#withFieldHistoryOncePerCropYear/#withPlantingHistoryQuality/#plantingRotationQuality; engine/crop-zones.ts#rotationPenaltyForZone`
- Report fix: Wire the once-per-crop-year guard into field/zone harvest writes, or remove the helpers and the doc claims.
- Recommendation: Wire the once-per-crop-year guard into live harvest writes, or remove the helpers and doc claims.
- Also seen in: land/crp-ready-strip-35 (L-05); land/dads-place-240 (L-05); land/field-zones (L-05); land/hill-quarter-160 (L-05); land/home-place-40 (L-05); land/irrigated-120 (L-05); land/river-bottom-80 (L-05) (raw findings: 7)

### EC2-004 — History series lack invariant/dedup coverage; helpers unwired (Medium)
- Status: CONFIRMED-OPEN — `assertHistoryAndGradedLots` checks only `field.fieldHistory`; no `zoneHistories`/`priorCropHistory` cap/order/dedup checks found.
- Source: - **Symbol targets:** `engine/state/invariants.ts#assertStateInvariants; engine/field-history.ts#withFieldHistory; engine/crop-zones.ts#appendZoneHistory`
- Report fix: Add an invariant that each fieldHistory/zoneHistories series is date-ordered with no duplicate (fieldId,zoneId,cropId,yearIndex).
- Recommendation: Extend `assertHistoryAndGradedLots` to check each `zoneHistories[zoneId]`/`priorCropHistory` series: cap 4, ascending years, no duplicate `(cropId,yearIndex)`.
- Also seen in: land/crp-ready-strip-35 (L-06); land/dads-place-240 (L-06); land/field-rotation-history (F-06); land/field-zones (L-06); land/hill-quarter-160 (L-06); land/home-place-40 (L-06); land/irrigated-120 (L-06); land/river-bottom-80 (L-06) (raw findings: 8)

### EC2-007 — Catalog acquisition basis narrower than prompt premise (Low)
- Status: CONFIRMED-OPEN — Prompt/docs assume a dual lease/purchase basis; catalog rows carry only one.
- Source: - **Symbol targets:** `src/farmbench/catalog/data/parcels.json; tools/registry/leases.ts#buy_land; tools/registry/land-auctions.ts#get_land_auctions`
- Report fix: Disclose the actual catalog basis (or add the missing rent/price row) in the prompt and design docs; do not assume a dual lease/purchase basis.
- Recommendation: DOC-ONLY — state the real catalog acquisition basis per parcel.
- Also seen in: land/crp-ready-strip-35 (L-07); land/dads-place-240 (L-07); land/hill-quarter-160 (L-07); land/home-place-40 (L-07); land/irrigated-120 (L-07); land/river-bottom-80 (L-07) (raw findings: 6)

### EC2-009 — CRP enrollment effects are read-only response data (Low)
- Status: CONFIRMED-OPEN — `crpEnrollmentEffects` returns acre effects in the response; no `postLedgerEntry` in that path.
- Source: - **Symbol targets:** `engine/programs.ts#crpEnrollmentEffects; tools/registry/leases.ts#enroll_crp; engine/ledger.ts#postLedgerEntry`
- Report fix: Post the annual payment once through the ledger or label the value advisory in the design docs.
- Recommendation: Post the CRP annual payment once via `postLedgerEntry` in `enroll_crp`, or DOC-ONLY label it advisory.
- Also seen in: land/crp-ready-strip-35 (CRP-01) (raw findings: 1)

### EC2-012 — Flower cut lot IDs omit ordinal / four-cut parity unenforced (High)
- Status: NEEDS-VERIFICATION — Lot-id mint and cut-flag logic not re-read at source this pass.
- Source: - **Symbol targets:** `engine/crop-zones.ts#harvestZone`/`#ZoneCommodityLot`/`#appendZoneHistory`/`#advanceAllZones`; `engine/zone-fanout.ts#planHarvestFanout`.
- Report fix: Mint `L-${fieldId}-${zoneId}-${cropId}-cut${n}` using `flowerCutting.cutsThisYear + 1`, add a `cutNumber` field to `ZoneCommodityLot`, call `appendZoneHistory` on every accepted cut, and enforce (or explicitly document) four-cut parity across zones in `planHarvestFanout`/`advanceAllZones`.
- Recommendation: Mint `L-${fieldId}-${zoneId}-${cropId}-cut${n}`, add `cutNumber` to `ZoneCommodityLot`, append history on every cut, enforce four-cut parity.
- Also seen in: land/flower-field-zones (F-07) (raw findings: 1)

### EC2-013 — No flower-cut work-order operation or crew binding (Medium)
- Status: CONFIRMED-OPEN — `WORK_ORDER_OPERATIONS` has no `cut_flowers` operation (per source-verified evidence).
- Source: - **Symbol targets:** `engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS`; `engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION`; `engine/zone-fanout.ts#planHarvestFanout`.
- Report fix: Add a `cut_flowers` operation to `WORK_ORDER_OPERATIONS`, bind a flower-cutting crew specialty in `SPECIALTY_FOR_OPERATION`, and have `planHarvestFanout` emit one bounded cut order per zone gated on the bloom window.
- Recommendation: Add `cut_flowers` to `WORK_ORDER_OPERATIONS`, bind a crew specialty in `SPECIALTY_FOR_OPERATION`, emit per-zone cut orders.
- Also seen in: land/flower-field-zones (F-08) (raw findings: 1)

### EC2-014 — Flower zones fall back to generic GDD target (Medium)
- Status: NEEDS-VERIFICATION — GDD tables not re-read at source this pass.
- Source: - **Symbol targets:** `engine/crop-zones.ts#ZONE_GDD_TARGETS`/`#ZONE_GDD_BASE_C`/`#plantZone`/`#replantZone`/`#advanceAllZones`; `catalog/data/crops`.
- Report fix: Add `cut_flowers`/`sunflower_flowers` entries to `ZONE_GDD_TARGETS`/`ZONE_GDD_BASE_C` sourced from `catalog/data/crops` (or `varieties.ts`) and remove the silent fallback for flower crops.
- Recommendation: Add flower GDD target/base rows sourced from the catalog and remove the silent 1200/10 fallback for flower crops.
- Also seen in: land/flower-field-zones (F-11) (raw findings: 1)

### EC2-015 — Pest degree-day band advisory-only in settlement path (Medium)
- Status: CONFIRMED-OPEN — `agronomy.ts#pestPressureComponents` has no `degreeDayThreshold` reference; helpers have no caller.
- Source: source-verified. `pests.ts#pestDegreeDaysForDay` has one advisory caller (`tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice`); `pestDegreeDayPressure` and `pestDailyGrowth` have no callers, and the live `agronomy.ts#pestPressureComponents` uses seeded fixed growth terms rather than `profile.degreeDayThreshold`. The band is a documented advisory gap, not a settlement defect.
- Report fix: Either consume `profile.degreeDayThreshold` in `agronomy.ts#pestPressureComponents` or label the band advisory-only in the `scout_field` description; no engine change is required for the honest-gap path.
- Recommendation: Consume `profile.degreeDayThreshold` in `pestPressureComponents`, or DOC-ONLY label the band advisory in `scout_field`.
- Also seen in: pests/corn-rootworm (V-03/F03); pests/dry-bean-sclerotinia (V-03/F03); pests/fusarium-head-blight (V-03/F03); pests/gray-leaf-spot (V-03/F03); pests/potato-late-blight (V-03/F03); pests/potato-provisional-diseases (V-03/F03); pests/soybean-aphid (V-03/F03); pests/waterhemp (V-03/F03); pests/white-mould (V-03/F03) (raw findings: 9)

### EC2-016 — Duplicated price authority: engine constant vs catalog row (Medium)
- Status: CONFIRMED-OPEN — Engine `AMENDMENT_PROFILES` cost constants duplicate catalog prices.
- Source: Engine `AMENDMENT_PROFILES.biochar.costCentsPerAcre = 9800` (engine/soil-amendments.ts:38) and catalog `soil_amendment.json` `base_price.amount_cents = 9800` are independent copies; `applySoilAmendment` (:183-185) reads only the engine constant. **Evidence: source-verified.**
- Report fix: Resolve the validated catalog price in `applySoilAmendment`, or generate the catalog JSON from `AMENDMENT_PROFILES`.
- Recommendation: Resolve validated catalog prices in `applySoilAmendment` (pass catalog context) or generate catalog rows from `AMENDMENT_PROFILES`.
- Also seen in: inputs/biochar (F-01); inputs/biologicals (F-01); inputs/compost (F-01); competitors/npc-orchard (NO-03) (raw findings: 4)

### EC2-017 — Catalog input SKU has no inventory-consuming application path (Medium)
- Status: CONFIRMED-OPEN — `applySoilAmendment` does not read `state.inventory`.
- Source: `order_input` buys the SKU into inventory (`placeInputOrder` input-market.ts:534, `deliverDueInputOrders` :985) but `applySoilAmendment` (soil-amendments.ts:142-240) never reads `state.inventory`. **Evidence: source-verified.**
- Report fix: Add an inventory-consuming application work order priced from the lot, or remove the SKU.
- Recommendation: Add an inventory-consuming application work order priced from the lot; emit a missing-inventory code when no lot exists.
- Also seen in: inputs/biochar (F-02); inputs/biologicals (F-02); inputs/compost (F-02) (raw findings: 3)

### EC2-018 — No application-window/timing gate in amendment application (Medium)
- Status: NEEDS-VERIFICATION — Application-window helper wiring not re-read at source this pass.
- Source: `applySoilAmendment` (:148-188) has no rate, growth-stage or calendar-window validation; any M/A/E day and any crop receive full factors. **Evidence: source-verified.**
- Report fix: Add a window check with `OUT_OF_WINDOW` code and efficacy haircut consumed by factor helpers.
- Recommendation: Add a shared growth-stage window check with an out-of-window code and efficacy haircut consumed by live factor helpers.
- Also seen in: inputs/biochar (F-03); inputs/biologicals (F-03); inputs/compost (F-03); inputs/compost (F-04) (raw findings: 4)

### EC2-019 — Alert enabling-tool / helper name drift in prose (Low)
- Status: NEEDS-VERIFICATION — Prompt/prose labels not re-read at source this pass.
- Source: `amendmentAlerts` emits `enablingTool: 'apply_amendment'` (:279,:288); only `apply_soil_amendment` is registered (registry/soil-amendments.ts:21). `findTool(alert.enablingTool)` fails. **Evidence: source-verified.**
- Report fix: Emit `apply_soil_amendment` in both branches.
- Recommendation: DOC-ONLY — correct enabling-tool/helper labels in prompts and plan prose.
- Also seen in: inputs/biochar (F-04); inputs/biologicals (F-04); inputs/compost (F-06); water/domestic-well (WF-08); water/irrigation-window-and-energy (WF-08); water/river-surface-right (WF-08); water/tile-drainage-system (TD-05); water/water-right-acquisition (WF-08) (raw findings: 8)

### EC2-001 — Strict-label mode opt-in; label reasons not published (Medium)
- Status: CONFIRMED-OPEN — `get_field_status` does not distinguish price-only from hard-blocked label reasons.
- Source: `strict`/`strictLabelMode` hard-blocks pollinator, max-rate, uncertified-RUP, high-wind, rainfast and inversion reasons before any chemical is consumed; `standard` prices pollinator/bee-hazard exposure and cuts efficacy while still booking the pass (registry/field-work.ts:218, handler :186). An agent that never passes `strict` can book a compliance-critical exposure at a price. **Evidence: source-verified.**
- Report fix: Publish which label reasons are price-only versus hard-blocked in `get_field_status`, and consider defaulting compliance-critical reasons to hard-block.
- Recommendation: Publish price-only versus hard-blocked label reasons in `get_field_status` and default compliance-critical reasons to hard blocks.
- Also seen in: inputs/crop-protection (F-02) (raw findings: 1)

### EC2-079 — No authorized fixed-seed dispatcher probe for entity economics (Medium)
- Status: NEEDS-VERIFICATION — No runtime probe artifact exists in scope; evidence limitation, not a code defect.
- Source: No source-only method isolates spray-SKU profit for seed 1001; the published reference is whole-farm and was not runtime-probed. **Evidence: source-verified.**
- Report fix: Add a counterfactual probe artifact with a fixed seed and explicit SKU attribution.
- Recommendation: DOC-ONLY — add a dated fixed-seed dispatcher probe artifact; no source change.
- Also seen in: inputs/crop-protection (F-03); inputs/lime (F-I5); inputs/nitrogen-fertilizer (F-I5); inputs/phosphate-potash (F-I5); infrastructure/culvert (CUL-ECON [Low] No fixed-seed entity-level economics evidence); infrastructure/ditch (DIT-ECON [Low] No fixed-seed entity-level economics evidence); infrastructure/fence (FEN-ECON [Low] No fixed-seed entity-level economics evidence); infrastructure/field-entrance (FENT-ECON [Low] No fixed-seed entity-level economics evidence); infrastructure/flower-cooler (F-C6 [Medium] economic viability not established); infrastructure/gate (GAT-ECON [Low] No fixed-seed entity-level economics evidence); infrastructure/generator (F-ECON [Low] No fixed-seed entity-level economics evidence); infrastructure/lane (LANE-ECON [Low] No fixed-seed entity-level economics evidence); infrastructure/pump (F-ECON [Low] No fixed-seed entity-level economics evidence); water/domestic-well (WF-10); water/frost-and-winterisation (WF-10); water/irrigation-window-and-energy (WF-10); water/pivot-irrigation-field-seam (SF-04); water/river-surface-right (WF-10); water/tile-drainage-system (TD-06); water/water-right-acquisition (WF-10); wildlife/crow (WLD-crow-05); wildlife/deer (WLD-deer-05); wildlife/goose (WLD-goose-05); competitors/npc-orchard (NO-05); competitors/npc-prairie (NP-04); competitors/npc-willow (NW-04); weeds/herbicide-carryover (WD-05); weeds/weed-resistance (WD-05); weeds/weed-seedbank (WD-05); input/diesel (F-03); input/mineral-mix-species-safety (F-03); input/tmr-ration (F-04); infra/controlled-drainage-outlet (F-D2 [Medium] economic viability not established); infra/farm-security-controls (F-S2 [Medium] economic viability not established); information/prepaid-subscriptions (PS-03) (raw findings: 35)

### EC2-022 — No flower plug SKU / tray unit (High)
- Status: CONFIRMED-OPEN — No plug SKU row exists in the catalog per source-verified evidence.
- Source: - **Symbol targets:** `catalog/data/products/seed.json; catalog/products.ts#loadProductCatalog; catalog/schemas.ts`
- Report fix: Add distinct `plug-cut_flowers` / `plug-sunflower_flowers` products with a validated tray/cell unit and price, or remove the plug claim from the design docs.
- Recommendation: Add plug SKUs with a validated tray/cell unit and price, or DOC-ONLY remove the plug claim.
- Also seen in: inputs/flower-seed-and-plugs (F-01) (raw findings: 1)

### EC2-023 — No flower variety rows (High)
- Status: CONFIRMED-OPEN — No flower variety rows in catalog/engine per source-verified evidence.
- Source: - **Symbol targets:** `catalog/data/varieties.json; engine/varieties.ts#varietiesForCrop/#rankVarieties`
- Report fix: Add at least one catalog and one engine variety per flower crop with GDD/maturity offsets.
- Recommendation: Add at least one catalog and one engine variety per flower crop with GDD/maturity offsets.
- Also seen in: inputs/flower-seed-and-plugs (F-02); inputs/seed-and-varieties (F-04) (raw findings: 2)

### EC2-024 — Flower/crop population not fully persisted into stand (Medium)
- Status: CONFIRMED-OPEN — `CropStand` persists only `populationFactor` and a canola-only target.
- Source: - **Symbol targets:** `catalog/seed-populations.ts#seedPopulationForCrop; engine/crop-completion.ts:883; engine/phenology.ts#createCropStand`
- Report fix: Thread the resolved flower population into `CropStandInput` (phenology.ts:254) at crop-completion.ts:883 and crop-zones.ts, and use it in emergence/yield.
- Recommendation: Thread resolved population into `CropStandInput` at crop-completion/crop-zones and use it in emergence/yield.
- Also seen in: inputs/flower-seed-and-plugs (F-03); inputs/seed-and-varieties (F-02) (raw findings: 2)

### EC2-025 — No flower-specific saved-seed / identity rule (Medium)
- Status: CONFIRMED-OPEN — `FLOWER_CROP_IDS` branch absent from `seedLotPlantingEligibility` per evidence.
- Source: - **Symbol targets:** `engine/varieties.ts#seedLotPlantingEligibility; catalog/schemas.ts#FLOWER_CROP_IDS`
- Report fix: Add a flower-crop branch keyed on `FLOWER_CROP_IDS` (schemas.ts:68) in `seedLotPlantingEligibility`.
- Recommendation: Add a `FLOWER_CROP_IDS` branch to `seedLotPlantingEligibility`.
- Also seen in: inputs/flower-seed-and-plugs (F-04) (raw findings: 1)

### EC2-026 — Prompt catalog counts / seed SKU stub / variety coverage stale (Medium)
- Status: NEEDS-VERIFICATION — Prompt catalog counts not re-read at source this pass.
- Source: - **Symbol targets:** `prompts/plan-prompt/inputs-09-flower-seed-and-plugs.md (reference only; not modified)`
- Report fix: Refresh the prompt/design note to distinguish seed SKUs (present) from plug SKUs and varieties (absent).
- Recommendation: DOC-ONLY — refresh prompt catalog counts and seed-SKU/variety claims.
- Also seen in: inputs/flower-seed-and-plugs (F-05); inputs/lime (F-L0); inputs/seed-and-varieties (F-03); inputs/seed-and-varieties (F-01) (raw findings: 4)

### EC2-028 — Fallback schemas over-advertise ignored arguments (Low)
- Status: CONFIRMED-OPEN — Fallback schema table over-advertises ignored keys per source-verified evidence.
- Source: **Evidence (source-verified).** `tools/input-schema-fallbacks.json#tools.order_input` lists many generic properties not consumed for fertilizer orders; caller price keys are ignored by handlers (correct), but the advertised schema is wider than the accepted set.
- Report fix: Publish per-action schemas in `tools/registry/inputs.ts` and mark ignored keys read-only in the fallback table.
- Recommendation: Publish per-action schemas and mark ignored keys read-only in the fallback table.
- Also seen in: inputs/lime (F-I4); inputs/nitrogen-fertilizer (F-I4); inputs/phosphate-potash (F-I4) (raw findings: 3)

### EC2-029 — Product expiry is a caller-supplied label with override (High)
- Status: CONFIRMED-OPEN — `isFertilizerProductExpired` honours caller `expiredOverride`; lots are not consulted.
- Source: **Evidence (source-verified).** `isFertilizerProductExpired` (`nutrient-timing.ts` 340-356) computes `expired` from `expiredStock`/`expiryDay` inputs and `blocked = expired && expiredOverride !== true`. `createFertilizerWorkOrder` (`registry-work-orders.ts` 1041-1065) forwards caller `expiredStock`/`expired_stock`/`expired`, `expiryDay`/`expiry_day` and `expiredOverride`/`expired_override` straight through; persisted inventory lots are not consulted on this application path. A caller can assert `expiredOverride:true` and bypass `EXPIRED_PRODUCT`.
- Report fix: Add an engine-owned expiry field to `InventoryLotState` written by `placeInputOrder`/delivery; derive expiry from reserved lots in `createFertilizerWorkOrder`; gate or remove `expiredOverride`.
- Recommendation: Add an engine-owned expiry field to `InventoryLotState`, derive expiry from reserved lots, gate/remove `expiredOverride`.
- Also seen in: inputs/nitrogen-fertilizer (F-I1); inputs/phosphate-potash (F-I1) (raw findings: 2)

### EC2-030 — No hard upper bound on fertilizer application rate (Medium)
- Status: CONFIRMED-OPEN — No per-product per-crop maximum rate enforced on application.
- Source: **Evidence (source-verified).** `createFertilizerWorkOrder` (`registry-work-orders.ts` 942-985) accepts any positive finite `rateLbPerAcre` (or a planned prescription); over-application is priced only through extra inventory consumption and downstream penalties, with no published maximum.
- Report fix: Add a published per-product/per-crop maximum rate to the recommendation table and enforce it with a specific `RATE_ABOVE_MAX` code disclosing the ceiling.
- Recommendation: Add a published per-product/per-crop maximum rate to the recommendation table and enforce it with a specific code.
- Also seen in: inputs/nitrogen-fertilizer (F-I2); inputs/phosphate-potash (F-I2) (raw findings: 2)

### EC2-031 — Infrastructure observation projection omits assets array (Low)
- Status: CONFIRMED-OPEN — `projectInfrastructureView` returns `machines`/`structures` but no `assets` array.
- Source: - **Evidence (source-verified):** src/farmbench/engine/observe-views.ts#projectInfrastructureView publishes machines, structures, power and winterisation but no infrastructure-asset array; notices now honour `notice.enablingTool` and status reads remain rich, so this is an observation-surface gap rather than hidden state.
- Report fix: Add an `assets` projection (id, kind, conditionPct, dueDay, failed) to `projectInfrastructureView` while keeping the status tool unchanged.
- Recommendation: Add an `assets` projection (id, kind, conditionPct, dueDay, failed) to `projectInfrastructureView`.
- Also seen in: infrastructure/culvert (CUL-OBS [Low] Infrastructure observation projection still omits an assets array); infrastructure/ditch (DIT-OBS [Low] Infrastructure observation projection still omits an assets array); infrastructure/fence (FEN-OBS [Low] Infrastructure observation projection still omits an assets array); infrastructure/field-entrance (FENT-OBS [Low] Infrastructure observation projection still omits an assets array); infrastructure/gate (GAT-OBS [Low] Infrastructure observation projection still omits an assets array); infrastructure/generator (F-OBS [Low] Infrastructure observation projection still omits an assets array); infrastructure/lane (LANE-OBS [Low] Infrastructure observation projection still omits an assets array); infrastructure/pump (F-OBS [Low] Infrastructure observation projection still omits an assets array) (raw findings: 8)

### EC2-032 — Flower cooler engine assets unreachable (no build tool) (Critical)
- Status: CONFIRMED-OPEN — `buildFlowerCoolerStructure` has no caller; `build_structure` accepts only barn/shed/bin.
- Source: **Evidence (source-verified).** Corrected premise: `INFRASTRUCTURE_ASSET_KINDS` now includes `flower_cooler` (`infrastructure-assets.ts` 137-151), `infrastructureDueDay` returns `FLOWER_COOLER_DUE_DAY=150` and cost `FLOWER_COOLER_CAPITAL_CENTS=400,000` (`infrastructure-service.ts` 27-28, 65-66, 84), `StructureState` has `bunchCapacity` (`state/storage-state.ts` 34), and `buildFlowerCoolerStructure` (`infrastructure-assets.ts` 423-487) creates the structure+asset with resale basis. BUT `buildFlowerCoolerStructure` has no caller (grep across `src/farmbench`), `build_structure` (`tools/registry/s
- Report fix: Add `flower_cooler` to `build_structure` enum and dispatch `buildFlowerCoolerStructure`; optionally add the template to a documented opening scenario.
- Recommendation: Add `flower_cooler` to the `build_structure` enum and dispatch `buildFlowerCoolerStructure`.
- Also seen in: infrastructure/flower-cooler (F-C1 [Critical] cooler engine assets are unreachable) (raw findings: 1)

### EC2-033 — Sale/grading not gated on working cooler (Medium)
- Status: NEEDS-VERIFICATION — `flowerCoolingGate` is used in `crop-completion.ts:1295` for the harvest overlay; market-channel sale gate not found.
- Source: **Evidence (source-verified).** `flowerCoolingGate` is called only in `tools/registry/storage.ts` 1073 (hold). Sale path `tools/registry/market-channels.ts` 612-640 bypasses the moisture gate for bunch units but never calls `flowerCoolingGate`; a graded bunch sale is not gated on a serviceable cooler. The hold gate is a partial enabling tool, not an end-to-end one.
- Report fix: Add a cooler precondition in `availableToolsForState`/sale gate for `cut_flowers`/`sunflower_flowers` grade/sale actions, requiring a cooler with capacity and `failed !== true`.
- Recommendation: Require a serviceable owned cooler in the `cut_flowers`/`sunflower_flowers` grade/sale gate with a named enabling tool.
- Also seen in: infrastructure/flower-cooler (F-C3 [Medium] sale/grading tools still do not require a working cooler); processing/flower-grading-line (FG-02) (raw findings: 2)

### EC2-034 — No recurring operating/energy cost posted for cooler (Medium)
- Status: CONFIRMED-OPEN — `flower-enterprise.ts#coolerCostCents` aggregates memos but no Night poster produces them.
- Source: **Evidence (source-verified).** `buildFlowerCoolerStructure` posts one construction entry and `flower-enterprise.ts#coolerCostCents` (50-54) aggregates ledger memos beginning `Build flower cooler`/`Flower cooler`, but no caller posts a recurring energy/handling cost, so the aggregator has nothing to sum on live ticks.
- Report fix: Post energy/handling cost from persisted cooler setpoints on each Night or per hold action via `postLedgerEntry` with a unique memo.
- Recommendation: Post a recurring energy/handling cost from persisted cooler setpoints via `postLedgerEntry` with a unique memo.
- Also seen in: infrastructure/flower-cooler (F-C4 [Medium] no operating/energy cost posted on live ticks) (raw findings: 1)

### EC2-035 — Nightly flower decay uses stamped values, not live cooler condition (Medium)
- Status: NEEDS-VERIFICATION — `crop-quality.ts:1079` now uses linked cooler condition for `holdingMode`, but still passes stamped `holdingTempC`.
- Source: **Evidence (source-verified).** `advanceFlowerQuality` (`flower-quality.ts` 138-189) is live from `crop-quality.ts` 1028-1049 but reads `storageQuality.holdingTempC/RhPct` stamped at hold time, not the cooler's current condition or setpoints. `failedStorageSpoilageFactor` (`infrastructure-assets.ts` 948-969) now includes `flower_cooler` and is consumed on the sale side (`market-system.ts` 388), but a failed cooler does not accelerate nightly decay.
- Report fix: Have `advanceFlowerQuality` read the linked cooler structure/asset state and apply `failedStorageSpoilageFactor` at Night.
- Recommendation: Pass live linked-cooler condition/setpoints (not stamped quality values) into `advanceFlowerQuality` at Night.
- Also seen in: infrastructure/flower-cooler (F-C5 [Medium] nightly decay reads stamped lot values, not live cooler condition) (raw findings: 1)

### EC2-036 — Water-acquisition caller acres understated (pricing bypass) (High)
- Status: ALREADY-FIXED — `tools/registry/water.ts:262-295` prices with `field.acres` and adds caller `acres` to `ignoredArgs`.
- Source: - **Evidence:** `tools/registry/water.ts#buy_water_right:229` takes `acres = numberArg(input,'acres', field.acres)`; validation at `:230` only requires 0 < acres ≤ field.acres. Price at `:251-255` uses that caller number (`acres×1,000`), but `acquireWaterRight` persists `acres: field.acres` (`engine/water-rights.ts:232`) and full catalog capacity (`:241`). `acres:1` on a 40-acre field pays 1,000¢ for the acres component and still receives a 40-acre entitlement.
- Report fix: Price with `field.acres` in `buy_water_right`, or persist `right.acres = purchasedAcres`; put a non-entitlement caller `acres` in `ignoredArgs` and mirror the check in `acquireWaterRight`.
- Recommendation: No code change: already priced from `field.acres` with caller acres ignored. Close the finding.
- Also seen in: water/domestic-well (WF-01); water/frost-and-winterisation (WF-01); water/irrigation-window-and-energy (WF-01); water/river-surface-right (WF-01); water/water-right-acquisition (WF-01) (raw findings: 5)

### EC2-037 — Missing/expired water right at irrigation completion silently no-ops (Medium)
- Status: NEEDS-VERIFICATION — Typed no-right notice not re-read at source this pass.
- Source: - **Evidence:** `engine/water-rights.ts#applyIrrigateCompletion:1110-1117` calls `ensureFieldWater(...)` with `parcelFeatures = undefined`; `ensureFieldWater` returns `undefined` for an expired/missing right (`:182-191`) and `:1117` returns state unchanged — no notice, no ledger, no work-order failure. The neighbouring burst branch at `:1094-1109` does write a durable notice.
- Report fix: When `resolved === undefined`, emit a typed `WATER_RIGHT_EXPIRED` / `NO_WATER_RIGHT` notice with `enablingTool:'buy_water_right'` and mark the work order failed.
- Recommendation: Emit typed `WATER_RIGHT_EXPIRED`/`NO_WATER_RIGHT` with `enablingTool` and fail the work order when no right resolves.
- Also seen in: water/domestic-well (WF-03); water/frost-and-winterisation (WF-03); water/irrigation-window-and-energy (WF-03); water/river-surface-right (WF-03); water/tile-drainage-system (TD-03); water/water-right-acquisition (WF-03) (raw findings: 6)

### EC2-038 — Null water-source recommendation lacks reason/enablingTool (Medium)
- Status: ALREADY-FIXED — `tools/registry/water.ts:184-196` emits `recommendationBlocked` with reason and `enablingTool`.
- Source: - **Evidence:** `tools/registry/water.ts#get_water_status:135-182` returns `recommendedSourceId: recommended?.id ?? null`. `catalog/water.ts#selectWaterSource:118-151` returns `undefined` when no source meets `annual_limit_ml`, drought availability >0 or the daily-capacity filter; at severity 1 the 75% surface source is exactly zero (cutoff `0.35+(1−0.75)·0.5 = 0.475`, `:76-78`). Per-source `availabilityFactor`/`capacityLpm` are exposed (`:147-163`) but there is no `noSourceReason` or enabling hint.
- Report fix: Add `recommendationBlocked` (annualLimit / droughtAvailability / dailyCapacity / noCatalog) and an `enablingTool` when `recommended === undefined`.
- Recommendation: No code change: `recommendationBlocked` already present. Align reason keys with the report if required.
- Also seen in: water/domestic-well (WF-04); water/frost-and-winterisation (WF-04); water/irrigation-window-and-energy (WF-04); water/river-surface-right (WF-04); water/water-right-acquisition (WF-04) (raw findings: 5)

### EC2-039 — get_water_status omits winterisation/burst state (Medium)
- Status: ALREADY-FIXED — `get_water_status` now publishes `winterisation` and `burst`/`burstUntilDay` per field.
- Source: - **Evidence:** `tools/registry/water.ts#get_water_status:164-200` returns rights/remaining litres, per-source availability/capacity/cost, `windowAdvice` and field ids, but no `winterisationStatus`, burst flag or repair deadline. That state is live elsewhere: `engine/water-rights.ts#winterisationStatus:677`, `#pipeBurstIrrigationGate:795`, and the separate `get_winterisation_status` tool (`tools/registry/infrastructure.ts:482-540`).
- Report fix: Add `winterisationStatus({...field.winterisedYearIndex, day:clock.day})` and burst-gate fields to each `fields[]` row of `get_water_status`.
- Recommendation: No code change: winterisation and burst state already published. Close the finding.
- Also seen in: water/domestic-well (WF-05); water/frost-and-winterisation (WF-05); water/irrigation-window-and-energy (WF-05); water/river-surface-right (WF-05); water/water-right-acquisition (WF-05) (raw findings: 5)

### EC2-040 — Energy tariff locked at purchase (Low)
- Status: NEEDS-VERIFICATION — Tariff documentation not re-read at source this pass.
- Source: - **Evidence:** `buy_water_right` stamps `energyCostCentsPerKwh: source.energy_cost_cents_per_kwh` onto the right (`tools/registry/water.ts:334-337`); settlement reads `right.energyCostCentsPerKwh` with source-type fallbacks (`engine/water-rights.ts:1230-1242`). Deterministic and non-exploitable — a caller tariff override is echoed in `ignoredArgs` (`:378-381`) — but a later catalog change does not propagate to existing rights.
- Report fix: Document the tariff as a locked contract term, or re-read the catalog tariff at settlement with provenance.
- Recommendation: DOC-ONLY — document the tariff as a locked contract term, or re-read catalog tariff with provenance.
- Also seen in: water/domestic-well (WF-06); water/frost-and-winterisation (WF-06); water/irrigation-window-and-energy (WF-06); water/river-surface-right (WF-06); water/water-right-acquisition (WF-06) (raw findings: 5)

### EC2-041 — Reclaimed-water drought branch unreachable in catalog (Low)
- Status: NEEDS-VERIFICATION — Reclaimed source catalog rows not re-read at source this pass.
- Source: - **Evidence:** `catalog/water.ts#waterSourceDroughtAvailability:75` implements the reclaimed cut `1 − 0.1·severity`, but `catalog/data/water/water.json:3-26` contains only `domestic_well` (well) and `river_surface_right` (surface). The branch is correct but dead for the shipped two-source catalog.
- Report fix: Either ship a reclaimed source row with its published tariff/reliability or mark the branch as a documented extension point outside the current catalog.
- Recommendation: DOC-ONLY — Ship a reclaimed source catalog row, or DOC-ONLY mark the branch an extension point.
- Also seen in: water/domestic-well (WF-07); water/frost-and-winterisation (WF-07); water/irrigation-window-and-energy (WF-07); water/river-surface-right (WF-07); water/water-right-acquisition (WF-07) (raw findings: 5)

### EC2-042 — Drainage status hardcodes slope; outlet state omitted (Low)
- Status: NEEDS-VERIFICATION — Drainage status accessor not re-read at source this pass.
- Source: - **Evidence:** `tools/registry/infrastructure.ts:866-873` calls `stormTileBlowoutProbability({rainMm, windMs, slopePct:2, tileCondition})` on `get_drainage_status` and omits `outletBlocked`; the live Night roll at `engine/agronomy-field-weather.ts:139-145` passes the field-derived `slopePct` plus `tileCondition` and `outletBlocked`. The published probability can disagree with the settled roll.
- Report fix: Derive `slopePct` from the same field accessor used by `agronomy-field-weather.ts` and include `outletBlocked` in `get_drainage_status`.
- Recommendation: Derive `slopePct` from the shared field accessor and include `outletBlocked` in `get_drainage_status`.
- Also seen in: water/domestic-well (WF-09); water/frost-and-winterisation (WF-09); water/irrigation-window-and-energy (WF-09); water/river-surface-right (WF-09); water/water-right-acquisition (WF-09) (raw findings: 5)

### EC2-043 — Packaged shelf-life bonus not admitted by tool schema (Medium)
- Status: CONFIRMED-OPEN — `packaged` does not appear in `tools/input-schema-fallbacks.ts`.
- Source: source-verified. `engine/value-added-processing.ts#processValueAddedBatch` applies `PACKAGED_SHELF_LIFE_BONUS_DAYS = 7` when `packaged` is true, and the tool handler reads `input['packaged']` (`tools/registry/value-added-processing.ts:54`). However the generated closed input schema (`tools/registry.ts#exportToolSchemas` / `input-schema-fallbacks.ts#fallbackArgKeysFor`) does not list `packaged`, so a provider cannot pass it; `additionalProperties: false` rejects it.
- Report fix: Add `packaged` to `TOOL_ARG_KEYS_BY_NAME['process_value_added_batch']` (or a hand-written schema) so the exported schema admits it.
- Recommendation: Add `packaged` to `TOOL_ARG_KEYS_BY_NAME.process_value_added_batch` / hand-written schema.
- Also seen in: processing/butter-line (VF4); processing/canning-line (VF4); processing/cheese-line (VF4); processing/curing-line (VF4); processing/flower-grading-line (FG-04); processing/freezing-line (VF4); processing/postharvest-lines (VF4) (raw findings: 7)

### EC2-044 — Compost turn/cure labour not charged or capacity-gated (Medium)
- Status: NEEDS-VERIFICATION — Compost labour gate not re-read at source this pass.
- Source: - **Symbol targets:** `tools/registry/manure-storage.ts#manureStorageToolEntries` (pile/turn cases); `engine/manure-storage.ts#turnCompost`/`#COMPOST_TURN_LABOUR_HOURS`/`#COMPOST_CURE_LABOUR_HOURS`; `tools/registry/perennial-blocks.ts#chargePerennialHours`.
- Report fix: Add an owner-hour gate and a `labour` debit to the `pile`/`turn` actions in `tools/registry/manure-storage.ts`, mirroring `chargePerennialHours`, and post the recorded `labourHours` as a cost at cure.
- Recommendation: Add an owner-hour gate and `labour` debit to `pile`/`turn` actions; post recorded `labourHours` at cure.
- Also seen in: manure/compost-windrow (M-07) (raw findings: 1)

### EC2-045 — No field-scout read of manure storage/windrow state (Medium)
- Status: NEEDS-VERIFICATION — `scout_field` facility read not re-read at source this pass.
- Source: - **Symbol targets:** `tools/registry/manure-storage.ts#manureStorageToolEntries`; `tools/registry/scouting.ts`; `engine/manure-storage.ts#manureAlerts`.
- Report fix: Add windrow turn-due/cured state to `scout_field` with `enablingTool: manage_manure`, or document the status action as the sole windrow read.
- Recommendation: Add facility fill/`daysToFull` to `scout_field` with `enablingTool: manage_manure`, or DOC-ONLY name the status tool as sole read.
- Also seen in: manure/compost-windrow (M-04); manure/lagoon (M-04); manure/management-plan (M-04); manure/pit (M-04); manure/stockpile (M-04); manure/waste-duty (M-04); weeds/weed-seedbank (WD-04) (raw findings: 7)

### EC2-046 — Manure storage invariant hardcodes facility/windrow/haul caps (Low)
- Status: CONFIRMED-OPEN — `invariants-extra.ts:1133-1135` hardcodes 12/12/24.
- Source: - **Symbol targets:** `engine/state/invariants-extra.ts#assertManureStorageState`; `engine/manure-storage.ts#MAX_MANURE_FACILITIES`/`#MAX_COMPOST_WINDROWS`/`#MAX_MANURE_HAULS`.
- Report fix: Import and reference the named constants; add a windrow-feedstock vs facility-level mass reconciliation check.
- Recommendation: Import `MAX_MANURE_FACILITIES`/`MAX_COMPOST_WINDROWS`/`MAX_MANURE_HAULS` into `assertManureStorageState` and add feedstock reconciliation.
- Also seen in: manure/compost-windrow (M-05); manure/lagoon (M-05); manure/management-plan (M-05); manure/pit (M-05); manure/stockpile (M-05); manure/waste-duty (M-05) (raw findings: 6)

### EC2-047 — Prompt identity premise stale: manure tables are distinct (Low)
- Status: NEEDS-VERIFICATION — Prompt wording not re-read at source this pass.
- Source: - **Symbol targets:** `engine/manure-storage.ts#MAX_COMPOST_WINDROWS`/`#CompostWindrowRecord`/`#COMPOST_TURNS_REQUIRED`/`#COMPOST_CURE_DAYS`; `engine/manure-application.ts#MANURE_PROFILE_BANDS`; `engine/waste-system.ts#WASTE_DUTY_REGULATIONS`.
- Report fix: Name the windrow collection and its cap in facing docs/prompt; identify the species/duty tables separately.
- Recommendation: DOC-ONLY — name `MANURE_STORAGE_KINDS` as the sole pricing/capacity authority and identify species/duty tables separately.
- Also seen in: manure/compost-windrow (M-06); manure/lagoon (M-06); manure/management-plan (M-06); manure/pit (M-06); manure/stockpile (M-06); manure/waste-duty (M-06) (raw findings: 6)

### EC2-048 — MMP filing retention window hardcoded (5 years) (Low)
- Status: CONFIRMED-OPEN — `compliance.ts:144` and `manure-invariants.ts:212` hardcode +5; `MMP_RECORD_RETENTION_YEARS` unimported.
- Source: `fileManureManagementPlan` sets `state.clock.yearIndex + 5` (`tools/registry/compliance.ts:144`); `manure-invariants.ts:212` independently requires `filedAt.yearIndex + 5`. The named constant `MMP_RECORD_RETENTION_YEARS = 5` (`manure-management.ts:23`) is not imported by either site; the literals agree today but can drift.
- Report fix: Import `MMP_RECORD_RETENTION_YEARS` in the compliance registry and invariant and use it for the retention stamp/check.
- Recommendation: Import `MMP_RECORD_RETENTION_YEARS` in the compliance registry and invariant.
- Also seen in: manure/management-plan (M-11) (raw findings: 1)

### EC2-049 — Pollution rider has no live activation path (Low)
- Status: ALREADY-FIXED — `waste-system.ts#activatePollutionRider` exists and is wired at `tools/registry/manure.ts:809`; the pack lists M-09 as both open and resolved.
- Source: `POLLUTION_RIDER_DEFAULT_CAP_CENTS = 0` (`waste-system.ts:648`). `pollutionLiabilityCents` (`:656-670`) prices rider cover only when `riderActive` is true with a positive cap. Its only production caller, `wasteInspectionOutcome` (`:687-724`), is invoked from `automation.ts:320-327` **without** `riderActive`/`riderCapCents`, so `riderActive` defaults false and liability is always the full spill penalty. A source search of `tools/registry/` finds no tool that writes a rider into state. The rider is a claim, not a mechanic.
- Report fix: Add an activation tool that persists `riderActive`/`riderCapCents` in the waste seam and pass them from `automation.ts:320`, or delete the rider from published economics until live.
- Recommendation: No code change: `activatePollutionRider` is live and wired. Close the stale finding.
- Also seen in: manure/waste-duty (M-09) (raw findings: 1)

### EC2-050 — Dead-stock disposal compounding realism-gated (Low)
- Status: CONFIRMED-OPEN — `advanceDisposalCompounding` remains realism-gated per source-verified evidence.
- Source: A live poster exists: `advanceDisposalCompounding` (`livestock-husbandry.ts:1490-1497`) uses `staleDisposalClock`/`deadStockCompliance` (`:1425-1456`) and `disposalCompoundingNight` (`finance/lifecycle-night.ts:47-52`) is called at `finance-system.ts:136`. But the helper returns state unchanged unless `rulesetId === 'realism_v1'` or `extendedSystems.enableDisposalCompounding === true` (`:1496-1497`), so under the `standard` ruleset used here there is no poster. Partially resolved, not fully fixed.
- Report fix: Enable disposal compounding in the standard ruleset, or document the realism gate in `lat.md/environmental-systems.md` and expose `enableDisposalCompounding` to the agent.
- Recommendation: Enable disposal compounding in the standard ruleset, or DOC-ONLY document the realism gate and expose the flag.
- Also seen in: manure/waste-duty (M-10) (raw findings: 1)

### EC2-051 — Wildlife seasonal-pressure formula stale in prompt (High)
- Status: NEEDS-VERIFICATION — Prompt formula text not re-read at source this pass.
- Source: - **Evidence (`source-verified`):** `wildlife.ts:216-222` = `round(uniform(seed,'wildlife',day,phase,index) × max(0,1−|day−200|/100) × 100)/100`; host gating at `:212-215`; comment at `:218-219` rejects a 0.25 baseline (`lat.md/precision-agronomy.md:67-71` agrees). The prompt's `0.25+0.75×…` would fabricate out-of-season crows.
- Report fix: Correct prompt/docs; do not change the engine.
- Recommendation: DOC-ONLY — correct the seasonal-pressure formula in prompt/docs, not the engine.
- Also seen in: wildlife/crow (WLD-crow-02); wildlife/deer (WLD-deer-02); wildlife/goose (WLD-goose-02); wildlife/rabbit (WLD-rabbit-02); wildlife/vole (WLD-vole-02) (raw findings: 5)

### EC2-052 — Wildlife damage cap stale in prompt (0.18) (Medium)
- Status: NEEDS-VERIFICATION — Prompt cap text not re-read at source this pass.
- Source: - **Evidence (`source-verified`):** `MAX_WILDLIFE_DAMAGE_SHARE = 0.18` (`wildlife.ts:147`, per-species sum 0.185); the prompt says 0.4.
- Report fix: Update prompt/docs to 0.18 or recalibrate with a documented per-species change.
- Recommendation: DOC-ONLY — update the damage cap text to 0.18 or document a per-species recalibration.
- Also seen in: wildlife/crow (WLD-crow-01); wildlife/deer (WLD-deer-01); wildlife/goose (WLD-goose-01); wildlife/rabbit (WLD-rabbit-01); wildlife/vole (WLD-vole-01) (raw findings: 5)

### EC2-053 — Wildlife observation caps are module constants, not state-derived (Low)
- Status: NEEDS-VERIFICATION — Prompt cap wording not re-read at source this pass.
- Source: - **Evidence (`source-verified`):** 12 records (`:135`), 30-day max age (`:141`), 4 controls (`:132`) are module constants; only age filtering is state-derived (`:494-505`, `:717-721`).
- Report fix: Reword prompt to 'module-bounded with state-age filtering'.
- Recommendation: DOC-ONLY — reword observation caps as module-bounded with state-age filtering.
- Also seen in: wildlife/crow (WLD-crow-06); wildlife/deer (WLD-deer-06); wildlife/goose (WLD-goose-06); wildlife/rabbit (WLD-rabbit-06); wildlife/vole (WLD-vole-06) (raw findings: 5)

### EC2-054 — Wildlife active-days window stale in prompt (Low)
- Status: NEEDS-VERIFICATION — Prompt active-days window not re-read at source this pass.
- Source: - **Evidence (`source-verified`):** `WILDLIFE_PROFILES.crow` has `vulnerableFromDay = 40`, `vulnerableToDay = 260` (`wildlife.ts:54-55`); the prompt claims 'active days 40–140'. `wildlifeVulnerableOnDay:447-458` uses these verbatim.
- Report fix: Update prompt/docs to 40–260, or recalibrate deliberately.
- Recommendation: DOC-ONLY — update the active-days window in prompt/docs.
- Also seen in: wildlife/crow (WLD-crow-07); wildlife/goose (WLD-goose-07) (raw findings: 2)

### EC2-055 — Wildlife profile display name drift (Low)
- Status: NEEDS-VERIFICATION — Prompt display label not re-read at source this pass.
- Source: **Current source:** `wildlife.ts:69` publishes the display name `Rabbits`, not the prompt's `Rabbit`.
- Report fix: align the prompt's entity display name with `Rabbits`.
- Recommendation: DOC-ONLY — align the prompt display name with the catalog.
- Also seen in: wildlife/rabbit (WLD-rabbit-10); wildlife/vole (WLD-vole-10) (raw findings: 2)

### EC2-056 — Duplicate active-sensor installs not refused (Medium)
- Status: CONFIRMED-OPEN — `duplicateActiveSensor` is defined at `engine/info-sensors.ts:171` with no caller.
- Source: source-verified. `info-sensors.ts#duplicateActiveSensor` is exported but a source-wide search finds no live caller in `buy_sensor` (`tools/registry/info-economy.ts`), so buying a second active sensor of the same kind/scope is not refused.
- Report fix: Call `duplicateActiveSensor(state, kind, fieldId)` in `buy_sensor` before the cash debit and return a specific `DUPLICATE_SENSOR` code.
- Recommendation: Call `duplicateActiveSensor` in `buy_sensor` before the debit and return `DUPLICATE_SENSOR`.
- Also seen in: sensor/farm-weather-station (MD-01/YM-02); sensor/market-data-terminal (MD-01/YM-02); sensor/rain-gauge (MD-01/YM-02); sensor/soil-moisture-probe (MD-01/YM-02); sensor/yield-monitor (MD-01/YM-02) (raw findings: 5)

### EC2-057 — Perennial multi-year bearing gate blocks in-year sale (High)
- Status: CONFIRMED-OPEN — Bearing gate is live; no engine change warranted per report.
- Source: source-verified. `engine/perennial-blocks.ts#harvestBlock` rejects while age < 4; `get_perennial_profiles` publishes `noMonetizationPath: true`/`yearsToBearing: 4` and `get_perennial_status` publishes `paybackBeyondHorizon`. A single 365-day run cannot bear apple. Source-derived arithmetic, not a runtime claim.
- Report fix: No engine fix is warranted; retain the bearing gate and the `noMonetizationPath`/`paybackBeyondHorizon` disclosures in `get_perennial_profiles`/`get_perennial_status`, and classify the crop as a capital/NAV play.
- Recommendation: DOC-ONLY — retain the bearing gate and publish `noMonetizationPath`/`paybackBeyondHorizon`.
- Also seen in: perennial/apple-orchard (P-07); perennial/cherry-orchard (CH-01); perennial/peach-orchard (P-07); perennial/vineyard-grape (P-07) (raw findings: 4)

### EC2-058 — NAV stand basis does not match removeBlock salvage (Medium)
- Status: CONFIRMED-OPEN — NAV basis vs `removeBlock` salvage differs per source-verified evidence.
- Source: source-verified. `engine/scoring.ts#computeNav` values the stand via `crop-valuation.ts#perennialStandValueCents` (remaining-life net return capped at establishment cost), while `engine/perennial-blocks.ts#removeBlock` credits `structure.resaleValueCents` which decays under `structuresWearNight`. The two bases differ; one-shot each, no double posting.
- Report fix: Document the NAV-versus-salvage basis gap in `get_perennial_status` (`tools/registry/perennial-blocks.ts`) and reconcile `crop-valuation.ts#perennialStandValueCents` with `engine/perennial-blocks.ts#removeBlock` if parity is required; no settlement semantics change here.
- Recommendation: DOC-ONLY — disclose the NAV/salvage basis gap in `get_perennial_status`; reconcile only if parity is required.
- Also seen in: perennial/apple-orchard (CH-06/P-08); perennial/cherry-orchard (CH-06); perennial/peach-orchard (CH-06/P-08); perennial/strawberry-planting (CH-06 family); perennial/vineyard-grape (CH-06/P-08) (raw findings: 5)

### EC2-059 — Provisional perennial yield/price has no settlement haircut (High)
- Status: NEEDS-VERIFICATION — Provisional haircut logic not re-read at source this pass.
- Source: source-verified + committed-artifact. `engine/perennial-blocks.ts#FAST_BEARING_PERENNIAL_PROVISIONAL` tags strawberry and `harvestBlock` marks the lot `provisional`, but `valueCents` uses the full 14,000 lb x 110c band; `catalog/source-register.ts` records the band as a plan estimate pending a sourced variety trial. No cash changes on the tag.
- Report fix: Apply an explicit provisional discount or calibration gate in `harvestBlock` and expose it in `sellPerennialFruitLot`, keeping `constantId` aligned with `catalog/source-register.ts`.
- Recommendation: Apply an explicit provisional discount/calibration gate in `harvestBlock` and expose it in `sellPerennialFruitLot`.
- Also seen in: perennial/strawberry-planting (ST-01) (raw findings: 1)

### EC2-060 — NPC capacity NAV scoring lever dead (High)
- Status: ALREADY-FIXED — `scoring.ts:958-985,1025-1047` implements and applies `npcCapacityNavAdjustmentCents`.
- Source: **Where.** `engine/competitor-arena.ts:25` defines `NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY = 20`; its only production reader is `createCompetitorSystem` at `:181-184`, which updates **NPC** NAV/cash (`:195-208`). `engine/scoring.ts` contains zero arena/competitor references (direct read, 0 matches).
- Report fix: Implement a bounded state-derived NPC-capacity adjustment in `scoreFarmRun` gated on `state.competitors !== undefined`, or delete the scoring claim and name queue cost as the sole authority.
- Recommendation: No code change: NAV capacity adjustment is live in `scoring.ts`. Close the finding.
- Also seen in: competitors/npc-hansen (NH-01) (raw findings: 1)

### EC2-061 — Elevator occupancy single-owner / zero per-row occupancy (High)
- Status: ALREADY-FIXED — `competitor-arena.ts#elevatorSlots` now maps all catalog competitors and caps the total.
- Source: **Where.** `competitor-arena.ts#elevatorSlots:104-137` uses `catalog.competitors[0]` for `bookedUnits` (`:110-113`) and `ownerId` (`:134`); `competitorArenaSummary:264-275` aggregates all four competitors; the catalog has four rows.
- Report fix: In `elevatorSlots`, sum `competitorBookedUnits` over every catalog competitor capped at `capacityUnits`, and publish per-owner contributions.
- Recommendation: No code change: `elevatorSlots` aggregates all definitions. Close the finding.
- Also seen in: competitors/npc-hansen (NH-02); competitors/npc-orchard (NO-04); competitors/npc-willow (NW-01) (raw findings: 3)

### EC2-062 — Runner arena helpers have no live player caller (High)
- Status: ALREADY-FIXED — `advanced-systems.ts:2053,2075,2081` calls `shareArenaCapacity`, `clearSharedMarket` and `relativeNavRanking`.
- Source: **Where.** `runner/competitors.ts#shareArenaCapacity:226`, `#clearSharedMarket:165` and `#relativeNavRanking:276` have no caller outside `validity/competitors.ts` and public re-exports (direct search of `src/farmbench`, 0 other matches). Live reads use `competitorArenaSummary`/`publicCompetitorRows` (`advanced-systems.ts:2038-2039`, `foundation.ts:681,727`).
- Report fix: Wire these helpers into `get_shared_market`/`get_competitors` and the sale/settlement path, or document them as validity-only and remove the live-effect claim.
- Recommendation: No code change: arena helpers are called from `advanced-systems.ts`. Close the finding.
- Also seen in: competitors/npc-hansen (NH-03); competitors/npc-orchard (NO-01); competitors/npc-prairie (NP-01); competitors/npc-prairie (NP-02) (raw findings: 4)

### EC2-063 — Named advance helper is a validity wrapper, not production tick (Low)
- Status: CONFIRMED-OPEN — `advanceCompetitorArenaState` has no production tick caller outside its definition/re-exports.
- Source: **Where.** `competitor-arena.ts#advanceCompetitorArenaState:287-295` delegates to `createCompetitorSystem(catalog).run(...)`; production installs the system in `facade.ts:288-291`, `runner/dispatcher.ts:459-463` and `engine/systems.ts:211-212`.
- Report fix: Document the helper as a validity convenience and direct probes at the installed tick system.
- Recommendation: Call `advanceCompetitorArenaState` from the production tick, or DOC-ONLY label the helper a validity convenience.
- Also seen in: competitors/npc-hansen (NH-04) (raw findings: 1)

### EC2-064 — get_competitors cannot refuse full queue / rank not published (High)
- Status: ALREADY-FIXED — `advanced-systems.ts:2081` computes `relativeNavRows` for the public arena read.
- Source: **Where.** `advanced-systems.ts#competitorsTool:2003-2070` (order 112, phase `*`, readOnly) always returns `OK`; `SLOT_FULL` with `npcBookedBu`/`nextAvailableDay` is in `logistics.ts:643-655,1233-1262`.
- Report fix: Describe the tool as disclosure or add a `queueStatus:"full"` hint to its payload.
- Recommendation: No code change: ranked rows are published by the arena read. Close the finding.
- Also seen in: competitors/npc-hansen (NH-05); competitors/npc-orchard (NO-02); competitors/npc-prairie (NP-03); competitors/npc-willow (NW-02) (raw findings: 4)

### EC2-065 — Apiary/pollination contention not wired (Medium)
- Status: NEEDS-VERIFICATION — Pollination seam not re-read at source this pass.
- Source: **Where.** The row carries crops alfalfa/canola (`competitors.json:50`), but no code path consumes those crop ids into apiary pollination demand. Search of `src/farmbench` shows no cross-reference from competitor arena to apiary state.
- Report fix: Either implement a bounded pollination-pressure seam or document apiary contention as out of scope for this entity.
- Recommendation: DOC-ONLY — Implement a bounded pollination pressure seam, or DOC-ONLY declare apiary contention out of scope.
- Also seen in: competitors/npc-willow (NW-03) (raw findings: 1)

### EC2-066 — Weed-ladder costs are engine constants, not catalog rows (Low)
- Status: CONFIRMED-OPEN — `WEED_TOOL_ECONOMICS` is an engine constant at `application-constraints.ts:1540`.
- Source: - **Evidence:** `application-constraints.ts#WEED_TOOL_ECONOMICS:1428-1438` hardcodes 800/1,400/2,800¢/acre with 0.4/0.6/0.1 h; `weedPassChargeCents:1446` and `agronomy.ts:434` derive the bill. No catalog row backs it.
- Report fix: Move the ladder into a validated catalog row; keep constants as fallback.
- Recommendation: Move the weed ladder into a validated catalog row read by `weedToolEconomics` and `scout_field`; keep constants as fallback.
- Also seen in: weeds/herbicide-carryover (WD-04); weeds/weed-resistance (WD-04) (raw findings: 2)

### EC2-067 — Fuel-delivery helper accepts unvalidated price (Low)
- Status: CONFIRMED-OPEN — `fuelDeliveryCostCents` only checks finiteness/non-negativity of its optional price.
- Source: `fuelDeliveryCostCents(litres, dieselCentsPerL = 120)` (fuel-pricing.ts:31-43) validates only that the optional price is finite and `>= 0`; a caller of the pure helper could pass a below-floor price and obtain a sub-floor quote. All public tools avoid this by deriving the price from `dieselQuoteCentsPerL` (machinery-logistics.ts:519-527,683,910,1011), and the default 120+15¢/L less the 5% tier still exceeds 120¢/L. **Evidence: source-verified; latent, not reachable through the public dispatcher.**
- Report fix: Clamp or reject `dieselCentsPerL < DIESEL_PRICE_CENTS_PER_L` inside `fuelDeliveryCostCents`, or drop the parameter and require the quote object.
- Recommendation: Clamp/reject `dieselCentsPerL < DIESEL_PRICE_CENTS_PER_L` in `fuelDeliveryCostCents`, or require the quote object.
- Also seen in: input/diesel (F-01) (raw findings: 1)

### EC2-068 — refuelTank clamps and omits reserve (Low)
- Status: CONFIRMED-OPEN — `engine/machinery.ts:496-503` clamps to capacity with no reserve/overfill result.
- Source: `refuelTank` (machinery.ts:495-501) returns `min(capacity, current + amount)` silently; it has no reserve parameter and does not reject an overfill. The prompt attributes capacity-failure and the 5 L reserve to this helper, but they actually live in the handler (`TANK_FULL`, `TANK_CAPACITY`, fill clamp at machinery-logistics.ts:567-585) and in `fuelBurnAgainstReserve` (:1221). The functional outcome (no litre minting, reserve respected) is correct. **Evidence: source-verified; naming/scope drift, not a functional defect.**
- Report fix: Add an explicit `TANK_OVERFILL` result to `refuelTank` and document the reserve as a burn-path invariant, or rename the helper to `clampTankLitres`.
- Recommendation: Return an explicit overfill result from `refuelTank` and document the reserve as a burn-path invariant.
- Also seen in: input/diesel (F-02) (raw findings: 1)

### EC2-069 — Hazard-override feed path omits copper withdrawal stamp (Medium)
- Status: CONFIRMED-OPEN — `allowHazard: true` feed path books a flat penalty with no withdrawal stamp.
- Source: The default `feed` handler hard-refuses cattle `mineral-mix` on sheep with `FEED_HAZARD_REFUSED` (registry-livestock.ts:545-567), but passing `allowHazard: true` books the pass with a flat `COPPER_TOXICITY` health penalty and no treatment/withdrawal record. The minerals path (`supplement_minerals`) does stamp the 28-day withdrawal and posts vet cost. An agent using the override can realize a sale before the published withdrawal expires. **Evidence: source-verified; a source-only defect, not a runtime-probed exploit.**
- Report fix: Route `allowHazard` copper cases through `assessCopperPoisoning`/`applyCopperPoisoning` so both paths stamp the same withdrawal and vet cost, or remove the override for `COPPER_TOXICITY`.
- Recommendation: Route `allowHazard` copper cases through `assessCopperPoisoning`/`applyCopperPoisoning` so both stamp withdrawal and vet cost.
- Also seen in: input/mineral-mix-species-safety (F-01) (raw findings: 1)

### EC2-070 — Copper composition engine-only, not catalog data (Low)
- Status: NEEDS-VERIFICATION — Copper catalog fields not re-read at source this pass.
- Source: `feed.json` lists `mineral-mix` (200¢/kg) and `sheep-mineral` (240¢/kg) but carries no copper field; the species-safety authority is `COPPER_MG_PER_KG_CATTLE_MINERAL = 160` (livestock-nutrition.ts:63). A caller cannot declare composition on purchase (good), but the catalog does not disclose the safety-relevant difference to an agent. **Evidence: source-verified.**
- Report fix: Add copper mg/kg and species scope fields to both feed rows (validated in `InputProductSchema`) and have `assessCopperPoisoning` read the catalog value.
- Recommendation: Add copper mg/kg and species scope to both feed rows, validated in `inputProductSchema`.
- Also seen in: input/mineral-mix-species-safety (F-02) (raw findings: 1)

### EC2-071 — Incomplete ration is priced, not refused (Medium)
- Status: CONFIRMED-OPEN — `evaluateRation` returns `missing` and a haircut; feed handler books the pass.
- Source: `evaluateRation` returns `missing` and an `outputMultiplier` of 0.75 (substitute-only) or 0.5, and the feeding tool books the pass with `missingComponents` disclosed (registry-livestock.ts:501,775-777). The prompt's "refuses a ration missing a published component" is not implemented as a hard rejection. **Evidence: source-verified.**
- Report fix: Add a `RATION_INCOMPLETE` reject branch in the feeding handler when `completeness.complete === false`, with an explicit opt-in override that still books the haircut.
- Recommendation: Add a `RATION_INCOMPLETE` reject branch when `completeness.complete === false`, with an opt-in haircut override.
- Also seen in: input/tmr-ration (F-01) (raw findings: 1)

### EC2-072 — Label-only TMR lot treated as complete (Medium)
- Status: NEEDS-VERIFICATION — TMR lot component validation not re-read at source this pass.
- Source: For a `tmr-ration` lot with no persisted `components`, `persistedMix` is undefined, `rationComponents` falls back to `['tmr-ration']`, and `evaluateRation` returns complete at the branch `effective.has('tmr-ration')` (livestock-ration.ts:246-253; registry-livestock.ts:469-475). The component gate can be bypassed by the label alone. **Evidence: source-verified.**
- Report fix: Require a persisted component list for any TMR lot (purchased or mixed) or treat a label-only TMR as a substitute with a 0.75 multiplier until components are recorded.
- Recommendation: Require a persisted component list for purchased/mixed TMR, or treat label-only TMR as a substitute.
- Also seen in: input/tmr-ration (F-02) (raw findings: 1)

### EC2-073 — Milk-component leg advisory-only (Low)
- Status: NEEDS-VERIFICATION — `deriveMilkComponents` wiring not re-read at source this pass.
- Source: `deriveMilkComponents` (dairy-operations.ts:577-605) reads only `daysInMilk`, `scc` and `mastitisCases`; ration completeness reaches milk *volume* via `livestock-tick-helpers.ts:534-539` but not fat/protein. The prompt's "milk components through the live species ration path" is not implemented. **Evidence: source-verified.**
- Report fix: Thread ration completeness into `deriveMilkComponents`, or document that ration affects volume only.
- Recommendation: Thread ration completeness into `deriveMilkComponents`, or DOC-ONLY state ration affects volume only.
- Also seen in: input/tmr-ration (F-03) (raw findings: 1)

### EC2-078 — Duplicate security-control install stacks coverage (Medium)
- Status: CONFIRMED-OPEN — `engine/farm-security.ts:196-235` uses `uniqueNoticeId` with no `(siteId,controlId)` duplicate guard.
- Source: **Evidence (source-verified).** `installSecurityControl` (`farm-security.ts` 196-258) generates its id with `uniqueNoticeId('SEC-...', controls)` (214), so installing the same `(siteId, controlId)` twice produces two distinct records, debits the full price twice and multiplies coverage twice. The tool (`tools/registry/farm-security.ts` 28-43) only checks `isSecurityControlId` and forwards to the engine. The factor floor (0.05) bounds the effect, but the duplicate is not a specific, non-destructive rejection as the stage gate requires.
- Report fix: In `installSecurityControl`, reject when `controls` already contains the same `(siteId, controlId)` with code `DUPLICATE_CONTROL`; echo both keys and post no cash.
- Recommendation: Reject duplicate `(siteId,controlId)` in `installSecurityControl` with `DUPLICATE_CONTROL` and no cash posting.
- Also seen in: infra/farm-security-controls (F-S1 [Medium] duplicate control install is not refused and stacks coverage) (raw findings: 1)

### EC2-076 — rankHaulDestinations does not exclude zero-capacity receivers (Medium)
- Status: NEEDS-VERIFICATION — Capacity filtering in `rankHaulDestinations` not fully re-read this pass.
- Source: - **Symbol targets:** `tools/registry/logistics.ts#rankHaulDestinations`/`#remainingReceivingBu`/`#receivingDestinationCapacities`; `engine/elevator.ts#elevatorBuyerAlternatives`.
- Report fix: In `rankHaulDestinations`, filter out channels where `remainingReceivingBu(state, channel.id, context.catalog) < quantityBu` (or expose a `slotFull` flag on each offer and have planners skip it), while keeping the `SLOT_FULL` gate as the authoritative backstop.
- Recommendation: Filter channels in `rankHaulDestinations` where `remainingReceivingBu < quantityBu` (or expose `slotFull`).
- Also seen in: logistics/feed-mill-receiver (L-02) (raw findings: 1)

### EC2-077 — feed_mill receiving band is provisional estimate (Low)
- Status: NEEDS-VERIFICATION — Feed-mill band calibration not re-read at source this pass.
- Source: - **Symbol targets:** `catalog/data/grain-handling/receiving.json`; `tools/registry/logistics.ts#receivingCapacityBu`/`#receivingDestinationCapacities`.
- Report fix: Replace the provisional band with a calibrated throughput source (or publish the confidence alongside `remainingBu` in `get_elevator_matrix` so agents can weight it); do not allow a tool argument to override it.
- Recommendation: Replace the provisional band with calibrated throughput, or publish confidence alongside `remainingBu`.
- Also seen in: logistics/feed-mill-receiver (L-01) (raw findings: 1)

### EC2-074 — Expired subscriptions accumulate against cap (Low)
- Status: NEEDS-VERIFICATION — Subscription pruning not re-read at source this pass.
- Source: - **Evidence:** `subscribe` (`tools/registry/info-economy.ts:408-500`) appends every purchase to `subscriptionRecords` (`:480-491`) and checks `length + 1 > MAX_SUBSCRIPTIONS = 12` (`:99`, `:450`). `activeSubscriptions` filters expired records only at read time (`info-subscriptions.ts:123-136`); there is no pruning action, so repeated annual renewals across many seasons can eventually hit `LIMIT_REACHED` with few active feeds.
- Report fix: Prune expired records at purchase time or count only active records against `MAX_SUBSCRIPTIONS`.
- Recommendation: Prune expired subscription records at purchase or count only active records against `MAX_SUBSCRIPTIONS`.
- Also seen in: information/prepaid-subscriptions (PS-01) (raw findings: 1)

### EC2-075 — Expired feed benefit ends without renewal hint (Low)
- Status: NEEDS-VERIFICATION — Advice renewal hint not re-read at source this pass.
- Source: - **Evidence:** `adviceSubscriptionMultiplier:245-280` returns fidelity 1 for an uncovered source and `advisedVisitCostCents:165-175` / `advisedLagDays:183-197` restore the published cost/lag after expiry. Enabling tools appear in `get_weather_forecast` when premium is absent (`tools/registry/observe.ts:605`) and in `get_info_value` pricing (`info-value.ts:134-140`), but `get_advice` itself returns the uncovered band without naming `subscribe`.
- Report fix: Add `enablingTool:'subscribe'` and the missing offer id to `get_advice` data when a covering offer exists but is inactive.
- Recommendation: Add `enablingTool: subscribe` and the missing offer id to `get_advice` when a covering offer is inactive.
- Also seen in: information/prepaid-subscriptions (PS-02) (raw findings: 1)


## ALREADY-FIXED (open in report, closed in current source)

| ID | Root cause | Closing source evidence |
| --- | --- | --- |
| EC2-036 | Water-acquisition caller acres understated (pricing bypass) | `tools/registry/water.ts:262-295` prices with `field.acres` and adds caller `acres` to `ignoredArgs`. |
| EC2-038 | Null water-source recommendation lacks reason/enablingTool | `tools/registry/water.ts:184-196` emits `recommendationBlocked` with reason and `enablingTool`. |
| EC2-039 | get_water_status omits winterisation/burst state | `get_water_status` now publishes `winterisation` and `burst`/`burstUntilDay` per field. |
| EC2-049 | Pollution rider has no live activation path | `waste-system.ts#activatePollutionRider` exists and is wired at `tools/registry/manure.ts:809`; the pack lists M-09 as both open and resolved. |
| EC2-060 | NPC capacity NAV scoring lever dead | `scoring.ts:958-985,1025-1047` implements and applies `npcCapacityNavAdjustmentCents`. |
| EC2-061 | Elevator occupancy single-owner / zero per-row occupancy | `competitor-arena.ts#elevatorSlots` now maps all catalog competitors and caps the total. |
| EC2-062 | Runner arena helpers have no live player caller | `advanced-systems.ts:2053,2075,2081` calls `shareArenaCapacity`, `clearSharedMarket` and `relativeNavRanking`. |
| EC2-064 | get_competitors cannot refuse full queue / rank not published | `advanced-systems.ts:2081` computes `relativeNavRows` for the public arena read. |

## Final: top 10 root-cause clusters and files to change

1. EC2-079 No authorized fixed-seed dispatcher probe for entity economics — 35 findings, 35 folders, NEEDS-VERIFICATION.
2. EC2-015 Pest degree-day band advisory-only in settlement path — 9 findings, 9 folders, CONFIRMED-OPEN.
3. EC2-003 Per-zone crop history not refreshed at harvest; zoneHistoryContributions discarded — 8 findings, 8 folders, CONFIRMED-OPEN.
4. EC2-004 History series lack invariant/dedup coverage; helpers unwired — 8 findings, 8 folders, CONFIRMED-OPEN.
5. EC2-019 Alert enabling-tool / helper name drift in prose — 8 findings, 8 folders, NEEDS-VERIFICATION.
6. EC2-031 Infrastructure observation projection omits assets array — 8 findings, 8 folders, CONFIRMED-OPEN.
7. EC2-005 Module-private constants cited as public symbols — 7 findings, 7 folders, CONFIRMED-OPEN.
8. EC2-002 History dedup helpers have no production caller — 7 findings, 7 folders, CONFIRMED-OPEN.
9. EC2-043 Packaged shelf-life bonus not admitted by tool schema — 7 findings, 7 folders, CONFIRMED-OPEN.
10. EC2-045 No field-scout read of manure storage/windrow state — 7 findings, 7 folders, NEEDS-VERIFICATION.

Source files needing change: `engine/crop-zone-commit.ts`, `engine/field-history.ts`, `engine/state/invariants-extra.ts`, `engine/state/invariants.ts`, `engine/agronomy.ts`, `engine/observe-views.ts`, `tools/input-schema-fallbacks.ts`, `tools/registry/water.ts`, `tools/registry/field-work.ts`, `tools/registry/manure-storage.ts`, `engine/farm-security.ts`, `engine/info-sensors.ts`, `engine/application-constraints.ts`, `engine/machinery.ts`, `engine/soil-amendments.ts`, `tools/registry/livestock.ts`; DOC-ONLY: `prompts/plan-prompt/*`, `lat.md/*`.
