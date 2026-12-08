# Verification - custom spraying

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/contractor-capacity.ts`: `BASE_RATE_CENTS.spraying = 900`, `PEAK_WEEK.spraying = 16`, `BASE_POOL_CREW_DAYS.spraying = 40`, 3-week spread, 25% cancellation, quote/booking helpers.
- `src/farmbench/tools/registry/machinery/hire-contractor.ts`: immediate pass without product/rate -> `ENABLING_TOOL_REQUIRED` (`spray_field`) at ~1000; `WO-CONTRACTOR-SPRAY` at 1015; single ledger posting at ~1085.

## Not verified

- Runtime dispatch, exact PHI/REI/pollinator gates inside the spray settlement (shared with the sprayer-hygiene audit), and the `RangeError` vs result-object boundary (CT-N1).
- Any economic outcome (no probe).

## Enhancement pass

Re-verified against the current tree, source-only (no dispatcher probe; any runtime claim would be seed 42, current ruleset, "standard diversified farm", 365 days - none is made here).

Re-verified (source-verified):
- `src/farmbench/engine/contractor-capacity.ts:62,75,86,91,102` - `BASE_RATE_CENTS.spraying = 900`, `PEAK_WEEK.spraying = 16`, `SEASON_SPREAD_WEEKS = 3`, `BASE_POOL_CREW_DAYS.spraying = 40`, `CONTRACTOR_CANCELLATION_PCT = 0.25`; `src/farmbench/engine/commercial-helpers.ts:13,24-28` - `CONTRACTOR_RATE_CEILING_MULTIPLE = 2.5` gives the 2,250c/acre cap.
- `src/farmbench/tools/registry/machinery/hire-contractor.ts:998-1007` - immediate spray without `productId` + positive rate returns `ENABLING_TOOL_REQUIRED` with `enablingTool: 'spray_field'` (code at 1000, enabling tool at 1003).
- `src/farmbench/engine/coop-system.ts:767-778,1184-1197` - a booked spray settles only against a completed `spray_field` order with matching field and `bookingId`; `src/farmbench/tools/registry-work-orders.ts:2116-2119` stamps that `bookingId`.
- `src/farmbench/engine/coop-system.ts:578-636` - cancellation posts the 25% forfeiture (`contractor_expense`/`cash`) and applies -3 contractor standing; `:1248-1275` applies +2 on a honoured booking.
- `src/farmbench/tools/registry/machinery.ts:409-432,455-505,653,1928` - the market view publishes eight weeks for both read tools.

Corrected:
- "9-week scan" -> the booking horizon and all scans are eight weeks (`contractor-capacity.ts:415`, `hire-contractor.ts:493-528`, `machinery.ts:653,1928`).
- "standing adjusts capacity not price" -> `bookContractor` prices from `contractorAdjustedRemainingPct`, so standing also moves the rate (`contractor-capacity.ts:381-400`).
- "WO-CONTRACTOR-SPRAY is the booked pass" -> that synthetic order exists only in the immediate branch (`hire-contractor.ts:1014-1042`); the booked pass is the agent's `spray_field` order.
- CT-N1 -> `contractorRate` throws only at <=0% remaining (`commercial-helpers.ts:20-22`) and all callers guard it; `bookContractor` returns a result object (`contractor-capacity.ts:425-430`).

Queries used: `grep CONTRACTOR_SERVICES|hireContractorToolEntry|getContractorMarketToolEntry`, `grep nextWeekWithCapacity`, `grep nine-week|9-week|eight-week|8-week`, `grep applySprayWorkOrder(`, `grep bookingId`, `grep cancel_contractor_booking`, `grep CONTRACTOR_RATE_CEILING_MULTIPLE|contractorRate`; reads of `contractor-capacity.ts`, `commercial-helpers.ts`, `hire-contractor.ts`, `crop-operations.ts`, `coop-system.ts`, `registry-work-orders.ts`, `field-work.ts`, `machinery.ts`, `lat.md/machinery-labor.md`.

Evidence classes: 12 source-verified, 0 committed-artifact, 0 runtime-probed, 0 historical. Runtime not re-probed.

### NEW-01 (High, source-verified) - immediate contractor spray ignores product inventory

- File/symbol: `src/farmbench/tools/registry/machinery/hire-contractor.ts` spray branch (`:981-1043`); `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` (`:800-1271`).
- Why: the immediate branch validates only that `productId` is non-empty and `rateLPerAcre > 0` (`hire-contractor.ts:986-1008`). `applySprayWorkOrderCore` walks inventory lots and consumes what it can (`crop-operations.ts:847-879`) but never refuses when `remaining > 0`; it then applies full-rate effects from `appliedRateLPerAcre` - resistance, REI/plant-back stamps, carryover, seedbank reduction (`:920-1153`). With no stock, `valueTaken = 0`, no ledger entry posts, and the field is still sprayed. `sprayEfficacyMultiplier` does not zero efficacy for missing stock (`src/farmbench/engine/sprayer-hygiene.ts:886-928`).
- Fix: in the immediate spray branch, check available litres for `productId` before calling `applySprayWorkOrder` (mirror `registry-work-orders.ts:1990-2012`) and refuse with `INSUFFICIENT_INVENTORY`/`ENABLING_TOOL_REQUIRED` (`order_input`) - or make `applySprayWorkOrderCore` return a refusal envelope when `remaining > 1e-9` - before any field mutation.
- Positive regression: buy 10 L, spray 2 L/acre on 4 acres -> succeeds, inventory falls by 8 L, `crop_protection` expense equals the lot value consumed, effects applied once.
- Negative regression: no product lot -> refusal, field unchanged (no REI, plant-back, seedbank or resistance change), no ledger entry.

### NEW-02 (High, source-verified) - immediate contractor spray bypasses the hard spray gates

- File/symbol: `hire-contractor.ts:1036-1042` calling `applySprayWorkOrder` directly; gate pipeline `src/farmbench/tools/registry/field-work.ts:364-445` and `src/farmbench/tools/registry-work-orders.ts:1790-2176`.
- Why: `spray_field` refuses on drift risk (`field-work.ts:374-398`), economic-threshold/resistance blocks (`:400-403`), label max rate (`:405-421`) and duplicate passes (`:422-442`), and `createSprayWorkOrder` enforces PHI/REI/plant-back/setback via `sprayLegalContextWithBuffer` + `checkStandardSprayBlocks` (`registry-work-orders.ts:2036-2084`). The synthetic `WO-CONTRACTOR-SPRAY` is already `status: 'complete'` and goes straight to settlement; the settlement only records post-hoc consequences (REI/plant-back stamps at `crop-operations.ts:1044-1102`, drift complaints, stop-breach penalty at `:1159-1242`). A hired crew therefore waives gates the owner-applied pass cannot.
- Fix: run the same legal/label/threshold authorities on the contractor effect data before `applySprayWorkOrder` (reuse `sprayLegalContextWithBuffer`, `checkStandardSprayBlocks`, `sprayThresholdBlock`, `duplicateSprayForField`), or refuse the immediate pass with `ENABLING_TOOL_REQUIRED` and route it through `spray_field`.
- Positive regression: active PHI/REI window or over-label rate -> `LABEL_VIOLATION`, no product consumed, no field mutation.
- Negative regression: clear field, in-label rate, stocked product -> pass applies exactly once and stamps the same REI/plant-back as `spray_field`.

### NEW-03 (Low, source-verified) - contractor standing shifts the quoted rate, not only capacity

- File/symbol: `src/farmbench/engine/contractor-capacity.ts#bookContractor` (`:381-400`), `#reputationAdjustedContractorCapacityPct` (`:499-514`); published intent `lat.md/machinery-labor.md:81`.
- Why: `remainingCapacityPct` is reputation-adjusted before `contractorQuotedRateCents` prices the booking, so score 0 pays more and score 100 pays less for the same physical week. The design says standing is a priority signal and the prompt requires capacity-only. The physical cap at `:385-395` only bounds headcount, not price.
- Fix: price from the physical `quote.remainingCapacityPct` and use the adjusted figure only for `availableCrewDays`; keep the published market view consistent with the charged rate.
- Positive regression: score 0 / 50 / 100 on the same week -> identical `rateCents`, different available crew-days (0.8/1.0/1.2 of physical, capped).
- Negative regression: score 100 cannot book more crew-days than the physical pool, and score 0 is not charged above the published quote.
