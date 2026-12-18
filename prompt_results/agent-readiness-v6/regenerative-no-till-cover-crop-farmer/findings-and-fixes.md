# Findings and fixes — regenerative no-till / cover-crop farmer

Source-first audit of the current codebase. Seed `1`; ruleset `realism_v1`; opening
`buildStartingState` (F-001, 40 leased ac, 2 zones + 1 m grid, $100,000 cash); horizon 365 days /
1,460 ticks. No tests or dispatcher probe were run; every claim below is **source-verified** unless
marked **historical** (a dated prior-report lead). Fixes are proposed, not applied — this audit did
not modify source.

Severity ladder: **Critical** = core-loop blocker / corruption / harness crash / money mint;
**High** = advertised capability dead, materially misleading, economically exploitable or major
compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** =
localized schema/document/helper drift.

Totals: **0 Critical · 3 High · 8 Medium · 8 Low**.

---

## F22-02 — High — Zoned crop advancement bypasses every quality channel

**Evidence (source-verified).** `src/farmbench/engine/agronomy.ts#createAgronomySystem` calls
`advanceAllZones(field.zones.filter(...), {...})` at line 2124 with **no `quality` argument**.
`src/farmbench/engine/crop-zones.ts#advanceZoneTick` (lines 800–820) therefore defaults
`waterQuality`, `nutrientQuality`, `pestQuality`, `physicalQuality`, `managementQuality` to `1` and
omits `pollinationFactor`; only kill gates (frost/heat/hail/waterlogging/drought) and GDD accrue.
The whole-field path computes these channels at `agronomy.ts` lines 1844–1852
(`amendmentUptakeFactor`, `intercropFactor`, physical), 2011–2038 (water, nutrient, pest,
management, rotation) and pollination at 1401–1412. The opening field F-001 is always zoned
(`buildOpeningStripZonesForField`), so the persona actually farms the degraded path.

**Fix.** Thread the already-computed whole-field quality bundle into `advanceAllZones` as `quality`,
but derive per-zone values from zone truth: compute `nutrientQuality` from
`applyCropNutrientUptake` against `field.zoneSoils[z.id]`; `waterQuality` from zone water stress/ET;
`pestQuality` from the field's persisted pressure and resistance; `physicalQuality` from
`tillagePolicySettlement`/`coverFractionForField`; `managementQuality` from
`refinedRotationQualityFactor` and `amendmentUptakeFactor × intercropFactor`; and `pollinationFactor`
from `canonicalPollinationFactor`. Add the zone-quality inputs to
`advanceZoneTick`'s caller in `agronomy.ts` (line 2124) rather than to defaults, so legacy
zone-less runs stay byte-identical.

**Positive regression.** Seed 1, F-001 zoned corn with a clover companion, compost amendment and a
dry spell: after N ticks the zone stand's `cumulativeQuality` is strictly below 1, and zoned
harvest grade/yield is lower than an identical unstressed control; amendment uptake and companion
competition factors measurably change the zoned result.

**Negative regression.** A zone with no companion, no amendment and adequate water/nutrients
produces exactly the legacy `cumulativeQuality` (no phantom penalty); an unknown zone id still
returns `ZONE_NOT_FOUND`.

---

## F22-03 — High — Zoned cover termination never pays the soil-service credit; published cycle unreachable

**Evidence (source-verified).** `src/farmbench/engine/crop-operations.ts#applyCoverTermination`
(lines 1446–1574) pays the 5,000¢/ac `other_income` service credit only inside
`if (isCoverMix && COVER_MIX_SERVICE_CREDIT_CENTS_AC > 0 && !coverCreditAlreadyPosted)`, where
`isCoverMix = field.cropStand?.cropId === 'cover_mix'` (line 1460). On a zoned field the stand lives
in `field.zones[*].cropStand`, so `isCoverMix` is false and the branch never fires. The zoned N
credit (`#zonedCoverTerminationNitrogenKgHa`, lines 1411–1443) **is** paid — this sub-defect is
resolved since the prior audit — but the service credit and field-level `cover_mix` history
(`withFieldHistoryOncePerCropYear`, lines 1499–1506) are likewise gated on `isCoverMix`. The
published `terminationWindow {startDay:60, endDay:151}` (display text at `observability.ts`
1142–1148, `observe.ts` 1103, `observe-views.ts` 3452–3455) is unenforced; as a fall-to-spring
practice it falls outside a day-1-start horizon.

**Fix.** In `applyCoverTermination`, derive `isCoverMix` from *either* `field.cropStand` or any
targeted zone whose `cropStand.cropId === 'cover_mix'` (reuse the zone list from
`zonedCoverTerminationNitrogenKgHa`). Gate the service credit and `withFieldHistoryOncePerCropYear`
on that combined predicate, keeping `serviceCreditPostedYearIndex` and
`hasHistoryRecordForCropYear` as the once guards. Replace the hard-coded window with catalog-derived
start/end + explicit `yearIndex`, and either enforce it at `createTerminateWorkOrder` or label it
plainly as advisory with `paybackBeyondHorizon` when its day exceeds the remaining horizon.

**Positive regression.** A zoned `cover_mix` stand terminated in-year posts exactly 5,000¢/ac ×
40 once to cash/other_income and writes one `cover_mix` field-history row; a second termination in
the same field-year posts nothing.

**Negative regression.** A non-cover zoned stand, or a field whose service credit was already
posted, posts no service credit; a termination outside an enforced window is refused with a
specific code and enabling tool.

---

## F22-04 — High — Paid amendments never reach a zoned crop

**Evidence (source-verified).** `src/farmbench/engine/soil-amendments.ts#amendmentUptakeFactor`
(line 479) and `#amendmentWaterFactor` (line 495) are consumed only in
`agronomy.ts#createAgronomySystem` whole-field quality sampling (lines 1844 and 2015).
`src/farmbench/engine/crop-nutrients.ts#amendmentNitrogenCreditPerTick` (lines 42–59) is applied at
`agronomy.ts` lines 1419–1430 into `field.soil` via `applyNutrientFlux`, while zoned stands settle
nutrient uptake against `field.zoneSoils` (`crop-zone-commit.ts` line 321 and zone D/E commits).
No zone path reads `field.amendments`.

**Fix.** In the zoned agronomy branch, compute per-zone slow N from
`amendmentNitrogenCreditPerTick(field, clock)` partitioned by zone acres and apply it to
`field.zoneSoils[z.id]` through `applyNutrientFlux`; multiply each zone's `nutrientQuality` by
`amendmentUptakeFactor(field, clock)` and its water quality by
`amendmentWaterFactor(field, clock)` before calling `advanceAllZones`. Keep the whole-field path
unchanged for zone-less fields and keep the cap/over-application logic single-writer.

**Positive regression.** With compost applied to F-001 and a zoned corn stand, the zone's
`nutrientQuality` and moisture-retention measurement improve relative to an identical no-amendment
control, and the slow N appears in `zoneSoils`, not only `field.soil`.

**Negative regression.** No active amendment → factors are exactly 1 and no N moves; an expired or
over-applied record cannot inflate zone N beyond the catalog credit window.

---

## F22-01 — Medium — Crop-plan realized cost is field-incomplete (memo defect resolved)

**Evidence (source-verified).** `src/farmbench/engine/crop-plan.ts#cropPlanLedgerVariance`
(line 249) now filters `postingFieldId(posting) === plan.fieldId` (line 263) — the prior
memo-substring defect is **resolved**. But `withPostingFieldId` is called from only two sites:
`src/farmbench/engine/crop-completion-harvest.ts` lines 515 (harvester stone damage) and 556 (rock
ingestion repair). Seed, fertilizer, chemical, field-work, storage and sale debits carry no
`fieldId`, so `realizedCostCents` understates and `marginVarianceCents` (which also uses unfiltered
lot value) is unreliable.

**Fix.** Stamp `fieldId` at each debit source that has a field: `placeInputOrder`/
seed consumption in `input-market.ts`, `createFertilizerWorkOrder` completion in
`crop-operations.ts#applyFertilizerWorkOrder`, spray completion in `#applySprayWorkOrder`,
tillage/posting in `#applyFieldOperationCompletion`, storage/drying debits in `storage.ts`/`drying.ts`,
and `sellSpotLot` in `markets.ts`. Use `withPostingFieldId` around each `postLedgerEntry`, keyed by
the known field id; also attribute `realizedLotValueCents` through the lot's harvest field
(`HarvestSummaryRecord.fieldId`) rather than `productId` alone.

**Positive regression.** A plan for F-001 followed by seed purchase, fertilizer, spray, harvest and
sale yields `realizedCostCents` equal to the sum of those field-tagged debits, and
`costVarianceCents` reconciles to a hand-built ledger total.

**Negative regression.** A plan for F-002 does not pick up F-001 postings; a lot sold from another
field is not counted in F-001's `realizedLotValueCents`; no `fieldId` is present on unrelated
non-field postings.

---

## F22-B — Medium — Graze-then-terminate banks the full companion-cover N credit

**Evidence (source-verified).** `src/farmbench/engine/intercropping.ts#grazeCoverCrop` reduces
`field.forageKgHa` by consumed biomass (line 381), but `#terminateIntercrop` banks a flat
`profile.nitrogenCreditKgHa` (line 454) regardless of remaining biomass; residue uses
`biomassKgHa × 0.6` where `biomassKgHa = field.forageKgHa` (line 450). The prompt's current-notes
flag this as still open. (The whole-field cover work-order path *is* biomass-based via
`coverCropNitrogenCredit(field.forageKgHa)`, so the defect is specific to the companion path.)

**Fix.** In `terminateIntercrop`, scale the N credit by the residual-biomass fraction relative to
`profile.forageKgHa` (mirroring `coverCropNitrogenCredit`/`residueFateCreditForBiomass`) and credit
the grazed-away share only through the manure already applied at graze time. Reuse
`residueFateNitrogenCreditKgHa` with `fate:'removed'` for the consumed fraction so no N is counted
twice.

**Positive regression.** Plant clover, graze away most forage, then terminate: soil N gain is
materially less than the un-grazed control and equals the residual-biomass credit; manure N from
the graze is the only other N source.

**Negative regression.** Terminating an un-grazed companion still banks the full catalog credit;
terminating with zero residual biomass banks no companion N; a second termination is refused.

---

## F22-05 — Medium — Companion termination N is flat per profile with no crop-year guard

**Evidence (source-verified).** `terminateIntercrop` (line 427) sets `terminatedYearIndex`, but
`plantIntercrop` allows replanting once that stamp exists (lines 171–176). Within a single year an
agent can plant→terminate→plant→terminate and bank `profile.nitrogenCreditKgHa` each time; there is
no equivalent of `withFieldHistoryOncePerCropYear` or the service-credit watermark on the companion
path.

**Fix.** Add a `nitrogenCreditPostedYearIndex` stamp to `IntercropState` and have
`terminateIntercrop` bank N only when the stamp differs from `clock.yearIndex`, while still
allowing residue/forage bookkeeping and the termination stamp to proceed. Alternatively route the
companion credit through `withFieldHistoryOncePerCropYear` and a catalog-backed once key.

**Positive regression.** Two plant/terminate cycles in the same crop year produce one N credit and
two seed debits; a cycle in the next year produces a second credit.

**Negative regression.** A second termination without an intervening plant is refused
(`PRECONDITION_FAILED`) and never changes soil N.

---

## F22-06 — Medium — Duplicate crop-plan IDs after an amendment or a second field

**Evidence (source-verified).** `src/farmbench/engine/crop-plan.ts#recordCropPlan` line 343:
`id: CROPPLAN-${clock.yearIndex}-${plans.length + 1}`. On amendment, `retained = plans.filter(c => c !== prior)`
so the surviving count is `plans.length - 1`, and the new id reuses the prior value; a plan for a
second field also collides. `assertCropAnimalCareState` (`invariants-extra.ts` lines 471–483) throws
on duplicate plan ids, rejecting the legitimate call at the dispatcher post-handler gate.

**Fix.** Derive the id from a persisted monotonic high-water sequence (as
`scheduler/work-orders.ts#allocateWorkOrderId` does), e.g. `CROPPLAN-${year}-${max(plans.map(numericSuffix)) + 1}`,
scanning all retained plans rather than array length; never reuse an id removed by amendment.

**Positive regression.** Amend a plan, then file a plan for a second field: both ids are unique and
both calls commit across a phase close.

**Negative regression.** A crafted duplicate id in loaded state is still rejected by
`assertCropAnimalCareState`; malformed/empty ids are rejected at `recordCropPlan`.

---

## F22-07 — Medium — `order_input` does not read advertised `product_id`/`productId`

**Evidence (source-verified).** `src/farmbench/tools/registry/inputs.ts` line 167:
`const productId = stringArgAny(input, 'product', 'item');`. The generated provider schema
advertises `product`/`product_id`/`productId`/`item` (fallback union + handler keys), so an agent
following the documented snake_case alias gets `UNKNOWN_ID` even for a valid catalog product.

**Fix.** Change the resolver to `stringArgAny(input, 'product', 'product_id', 'productId', 'item')`
and echo any unused alias in `ignoredArgs`; add the alias to `TOOL_ARG_ALIASES`/handler-key mapping
so provider schema and dispatch agree.

**Positive regression.** `order_input` with `product_id:'corn-seed'` (or `productId`) orders the same
product and mints the same scheduled delivery as `product:'corn-seed'`.

**Negative regression.** An unknown product id still returns `UNKNOWN_ID` with the published list;
quantity remains a positive safe integer and stock caps still apply.

---

## F22-09 — Medium — Zoned cover-mix harvest is bookable then throws in-tick

**Evidence (source-verified).** `src/farmbench/engine/zone-fanout.ts#planHarvestFanout` (lines 269–340)
checks stand presence/failure/maturity/PHI but not saleability. `createZonedHarvestWorkOrder`
(`registry-work-order-harvest.ts` line 675) books the order. During zone commit,
`src/farmbench/engine/crop-zones.ts#harvestZone` throws `ToolInputError('UNSELLABLE_CROP: zone ... has
no saleable grain crop')` for `cover_mix` (line 1243), failing the phase advance until the order is
cancelled.

**Fix.** Add a saleability check in `planHarvestFanout` (reuse
`market-sale-paths.ts#saleRefusalFor`/`UNSELLABLE_CROP_CODE`) so a `cover_mix` zone is reported as an
`ok:false` line with code `UNSELLABLE_CROP` and an enabling tool (`terminate_cover`) at booking;
keep `harvestZone`'s throw as a defensive backstop.

**Positive regression.** Booking harvest on a zoned cover returns a specific refusal naming
`terminate_cover` and no work order is created; the next tick completes normally.

**Negative regression.** A saleable mature grain zone still books and harvests; a failed/PHI-blocked
zone keeps its existing codes.

---

## F22-10 — Medium — Cover termination window is display-only and year-ambiguous

**Evidence (source-verified).** Hard-coded `{startDay:60, endDay:151}` appears at
`observability.ts#getFieldStatus` lines 1142–1148, `observe.ts` line 1103 and `observe-views.ts`
3452–3455. No termination tool or work-order builder reads a window (`grep` finds no enforcement
symbol). A cover planted in the catalog Sep–Oct window would mature for a spring window in the
following year (day 425–516), beyond a 365-day horizon starting day 1.

**Fix.** Source the window from the crop catalog (`cover_mix.json` handling/calendar) plus explicit
`yearIndex`; publish `paybackBeyondHorizon` when its absolute day exceeds the remaining horizon.
Either enforce it in `createTerminateWorkOrder` with a specific `OUT_OF_WINDOW` code and enabling
tool, or mark the field `terminationWindow` explicitly `advisoryOnly: true` so the status does not
imply a gate.

**Positive regression.** Field status shows a catalog-derived window with its year and advisory flag;
an enforced-window run refuses an out-of-window termination with a named recovery tool.

**Negative regression.** An in-window termination still succeeds and pays the N/service credit once;
no display value drifts from the catalog.

---

## F22-16 — Medium — `scout_field` unusable on zoned stands; spray gate skipped

**Evidence (source-verified).** `src/farmbench/tools/registry/field-work.ts#scout_field` line 730–737
returns `NO_CROP` when `field.cropStand === undefined` despite advertising `zoneId` scoping (the
zones are read at lines 716–729 but the stand check still uses the whole-field seam).
`src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock` line 124 returns `null`
when `field.cropStand === undefined`, so neither the `SCOUT_REQUIRED` enabling gate nor the 0.9
resistance limit applies on zoned fields.

**Fix.** In `scout_field`, fall back to `field.zones[*].cropStand` (with `zoneId` selecting one) for
pressure/advice; in `sprayThresholdBlock`, resolve the effective stand from zones and reuse the
same gate as the whole-field path so a zoned booking also requires scouting and enforces the
resistance limit. Return a specific `NO_CROP` only when neither seam has a stand.

**Positive regression.** A zoned corn stand can be scouted by zone and a spray booking on it is
refused until scouting exists; after scouting it succeeds.

**Negative regression.** Bare ground still returns `NO_CROP`; an unknown zone id still returns
`ZONE_NOT_FOUND`; a low-resistance whole-field spray keeps its existing behavior.

---

## F22-11 — Low — `get_intercrop_status` publishes an alert count and omits whole-field cover stands

**Evidence (source-verified).** `intercroppingToolEntries` order 154 line 188:
`alerts: intercropAlerts(state).length`. `fields` is filtered by `field.intercrop !== undefined`
(line 147), so a whole-field `cover_mix` stand (which `intercropAlerts` now recognizes at
`intercropping.ts` lines 526–534) is absent from the rows even though its alert contributes to the
count.

**Fix.** Return `alerts: intercropAlerts(state)` (the full objects with `message`/`severity`/
`enablingTool`) and include fields whose `cropStand.cropId === 'cover_mix'` in `fields` with
`synthetic` intercrop fields and `nitrogenCreditKgHa` from `cover_mix` catalog.

**Positive regression.** A field with a standing whole-field cover appears in `fields` and its
termination alert carries `enablingTool: terminate_intercrop`.

**Negative regression.** A field with no cover/intercrop yields `fields:[]`, `alerts:[]`; no alert
is dropped from the main observation fan-in.

---

## F22-12 — Low — `terminate_intercrop` bound-terminate alternative unreachable

**Evidence (source-verified).** `intercroppingToolEntries` order 153 lines 103–124 detects a bound
`terminate_cover` work order when no unterminated companion exists and returns a success-looking
path, but then calls `terminateIntercrop` (line 125), which requires `field.intercrop !== undefined`
(`intercropping.ts` line 435) and returns `UNKNOWN_FIELD`/`PRECONDITION_FAILED`. The alternative
never terminates the bound cover.

**Fix.** When `companionField === undefined && boundTerminate !== undefined`, route to the
cover work-order termination path (or return a specific `ENABLING_TOOL_REQUIRED` that names
`start_work_order`/`terminate_cover` without implying success); do not call `terminateIntercrop`.

**Positive regression.** A bound `terminate_cover` order on a field without a companion is
terminated through the documented alternative and the order is marked complete.

**Negative regression.** A field with neither a companion nor a bound order returns
`ENABLING_TOOL_REQUIRED` with no mutation.

---

## F22-13 — Low — Status shows whole-window N, agronomy applies per-tick N

**Evidence (source-verified).** `soil-amendments.ts#amendmentNitrogenCredit` (line 509) sums the
full `profile.nitrogenCreditKgHa` of every active record; `get_amendment_status` publishes it as
`nitrogenCreditKgHa` (`soilAmendmentToolEntries` line 111). Live agronomy applies
`amendmentNitrogenCreditPerTick` = `credit/(durationDays×4)` per tick (`crop-nutrients.ts` line 42,
`agronomy.ts` line 1419).

**Fix.** Rename the status field to `nitrogenCreditWindowKgHa` and add `nitrogenCreditPerTickKgHa`
computed from `amendmentNitrogenCreditPerTick(field, clock)`, or report both with explicit basis
labels so an agent budgeting from status is not misled.

**Positive regression.** For one compost record, status exposes both the full window credit and the
per-tick amount, and their ratio matches `durationDays×4`.

**Negative regression.** No active amendment → both values are 0; expired records are excluded.

---

## F22-14 — Low — Prepaid seed-treatment amendment now has a producer but bypasses the cap

**Evidence (source-verified).** Prior "no producer" sub-defect is **resolved**:
`src/farmbench/engine/crop-completion.ts#applyPlantCompletion` line 1264 calls
`recordPrepaidAmendment` when the planted seed lot carries `seedTreatment`. However
`src/farmbench/engine/soil-amendments.ts#recordPrepaidAmendment` (line 440) appends without
checking `MAX_AMENDMENTS_PER_FIELD` or booking the 900¢/ac over-application penalty, so repeated
treated-seed plantings on different days can exceed the six-record cap.

**Fix.** Reuse the same bounded-upsert helper as `applySoilAmendment`: enforce
`MAX_AMENDMENTS_PER_FIELD`, apply `AMENDMENT_OVER_APPLICATION_PENALTY_CENTS_PER_ACRE` to a third
simultaneously active record of the same id, and keep the same-day idempotency key.

**Positive regression.** Six treated-seed plantings leave six records; a seventh is refused or
penalized exactly as the paid path would be, with no second charge for the treatment itself.

**Negative regression.** Replanting on the same clock stamp remains a no-op (no duplicate record);
no N is charged twice.

---

## F22-15 — Low — Tillage switch with pending forbidden order is a generic invariant violation

**Evidence (source-verified).** `set_tillage_system` (`field-work.ts` line 1699) writes the field
without checking pending work orders; `assertTillageState` (`invariants-extra.ts` line 2226) throws
`NO_TILL_FORBIDS_TILL on F-001` at the dispatcher post-handler gate, surfacing as generic
`VALIDATION_ERROR`/`INVARIANT_VIOLATION` with no enabling tool.

**Fix.** Pre-check in the handler with `tillageSystemForbids(field, order.operation)` over pending
orders on that field and return a specific code (e.g. `TILLAGE_CONFLICT`) naming the order ids,
`reason: tillageConflictReason(...)`, and `enablingTool: 'cancel_work_order'`.

**Positive regression.** Switching to `no_till` with no pending till succeeds; with a pending till
it is refused with the named order and recovery tool, and the pending order is untouched.

**Negative regression.** A field with a pending `spray`/`plant` (allowed operations) can still
switch policy.

---

## F22-17 — Low — `NEEDS_INPUT_DELIVERY` advertised but never emitted

**Evidence (source-verified).** `lat.md/tool-catalog.md` line 82 says planting before delivery is a
`NEEDS_INPUT_DELIVERY` rejection. The code is registered in `tool-codes.ts` lines 404/775 and has a
UI label, but no engine/tool emitter; `input-market.ts#requireSeedInventoryForPlantOrder` returns
`INSUFFICIENT_INVENTORY` with `enablingTool: order_input`.

**Fix.** Either emit `NEEDS_INPUT_DELIVERY` (with `dueDay`/`etaTick`/`enablingTool: order_input`)
from the seed-inventory gate when a pending `input_delivery` exists for the product, or correct
`tool-catalog.md` to name the live `INSUFFICIENT_INVENTORY` code. Avoid both codes for one condition.

**Positive regression.** Planting before the ETA yields the documented code with the order's ETA and
recovery tool; after delivery the same call succeeds.

**Negative regression.** Planting with no seed order at all yields `INSUFFICIENT_INVENTORY` without
a fabricated ETA.

---

## F22-18 — Low — `plant_intercrop` ignores `interseed_allowed` and the planting window

**Evidence (source-verified).** `intercroppingToolEntries` order 151 handler (lines 32–43) checks
only `isIntercropId(companionId)`; `plantIntercrop` (`intercropping.ts` line 157) checks field/fish
pond/standing companion/profile/cash but never the catalog crop's `interseed_allowed` flag or its
planting window. `get_crop_guide` publishes `interseedAllowed`, so the agent sees a constraint the
handler ignores.

**Fix.** In the handler, consult `context.catalog.crops.crops` for the cash crop on that field and
refuse with a specific `INTERSEED_NOT_ALLOWED`/`OUT_OF_WINDOW` code when the crop forbids
interseeding or the day is outside the cover's catalog window; echo the flag/window in the refusal
data. Keep `cover_mix` as the sanctioned interseed crop.

**Positive regression.** Companion planting into a corn field (`interseed_allowed:false`) is refused
with the catalog reason; planting `cover_mix` in its Sep–Oct window succeeds.

**Negative regression.** A field with no cash crop can still take a cover companion as today; an
unknown companion id still returns `UNKNOWN_PRODUCT`.

---

## F22-19 — Low — `set_tillage_system` description omits per-tick settlement

**Evidence (source-verified).** `field-work.ts#set_tillage_system` description (line 1698) says the
strategy "shapes residue, compaction and erosion on later till passes". In fact
`tillage-policy.ts#tillagePolicySettlement` (line 140) is called every agronomy tick and no-till
also forbids till passes entirely (`TILLAGE_FORBIDDEN_OPERATIONS`).

**Fix.** Amend the tool description to state that residue retention and compaction relief settle
each tick without a till pass and that `no_till`/`strip_till` refuse `till`/`plow` orders.

**Positive regression.** Provider schema description names both the per-tick effect and the
forbidden operations; no handler change required.

**Negative regression.** No runtime regression expected (documentation-only); schema-version bump
only if the project's `TOOL_SCHEMA_VERSION` policy requires it.
