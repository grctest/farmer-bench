# Findings and fixes

Severity-ranked, from the current tree and fixed-seed `--seed 1` probes on 2026-12-28. Every finding cites a live-caller chain and/or a probe result.

## F-01 (High) — The residue-test failure path is unreachable for lawful saleable lots

- **Evidence (probe):** `run_residue_test` on a traceable clean milk/eggs lot always returns `passed: true` and charges the 1,500 c fee; on a herd in withdrawal it returns `WITHDRAWAL_ACTIVE` (no fee); on a corn lot it returns `VALIDATION_ERROR` "product is not residue-tested". A `passed: false` result only appeared for an untraceable lot (`UNT-MILK-4`, `FOREIGN_MATTER`, 30,000 c fine), and `sell_product` then refused it with `TRACEABILITY_INCOMPLETE` before the residue gate.
- **Cause:** `src/farmbench/engine/food-safety.ts#residueTestOutcome` (line 252) only has nonzero `residueRisk` when `withdrawalActive` is true and `foreignMatterRisk` when `traceable === false`. `src/farmbench/tools/registry/food-safety-residue-lab.ts` blocks active withdrawals in `residueLabGate` (line 51) and then calls `residueTestOutcome({ ..., withdrawalActive: false })` (line 279). `src/farmbench/tools/livestock/registry-livestock-sales.ts` refuses untraceable `residueTestRequired` products first (lines 848-858). Result: the `RESIDUE_REJECTED` branch (line 912 onward), the 30,000 c fine and the −10 `livestock_buyer` standing dock cannot trigger for a traceable, non-withdrawn lot.
- **Fix:** In `run_residue_test`, derive `withdrawalActive` from persisted herd state (or allow a test during withdrawal); or introduce a persisted per-lot contamination input consumed by `residueTestOutcome`. Do not hardcode `withdrawalActive: false` at `food-safety-residue-lab.ts:279`. Add a regression test that a traceable lot with nonzero risk can return `RESIDUE_REJECTED` at `sell_product`.

## F-02 (High) — `get_observation` hides harvested / downgraded lots behind a 4-lot id-sorted cap

- **Evidence (probe):** after a PHI harvest the session held 5 lots; `get_observation.sales.saleableLots` returned only `L-001 diesel`. `get_inventory` and `get_storage_status` did expose the new lot.
- **Cause:** `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` slices `[...state.inventory].filter(qty>0).sort(byId).slice(0, SALES_SLICE_LIMIT)` (lines 1597-1602) with `SALES_SLICE_LIMIT = 4` (`src/farmbench/engine/observe-views-slices.ts:109`).
- **Fix:** remove the cap, or rank by risk/recency rather than id and publish `saleableLotCount` / `saleableLotsTruncated`. A new lot's `phiViolated`, `gradeDiscountRate` and `mycotoxinRiskIndex` should not vanish from the primary observation just because four opening lots sort earlier.

## F-03 (Medium) — Crop traceability is not enforced at sale, contradicting the docs

- **Evidence (probe):** a bare corn lot with `traceabilityComplete = false` sold at `sell_spot` for 46,000 c (`OK`); a bare milk lot returned `TRACEABILITY_INCOMPLETE`.
- **Cause:** `sell_spot` passes `requireTraceability: residueTestRequired(lot.productId)` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:430`), and `residueTestRequired` (`src/farmbench/engine/food-safety.ts:47`) is false for all grain crops. `lat.md/compliance-trade.md` ("Food safety") says traceability gates "animal and crop sales".
- **Fix:** enforce `requireTraceability` for grain at `sell_spot` (and any other grain outlet using `lotConsumptionBlock`), or correct the doc if the exemption is intentional.

## F-04 (Medium) — A downgraded/PHI lot is carried at par in inventory NAV until sold

- **Evidence (probe):** compliant and PHI lots both had `valueCents: 3,312,000` and pre-sale NAV 25,621,440 c; the 15% penalty appeared only when `sell_spot` was called (NAV delta −8,267 vs −503,032).
- **Cause:** `state.inventory` is valued at `lot.valueCents` in `src/farmbench/engine/scoring.ts#collectRawSums`; `refusedLotNavHaircutCents` only haircuts refused/unsound lots and `sample` is not in `UNSOUND_LOT_GRADES` (`food-safety.ts`).
- **Fix:** value held inventory at `effectiveGradeForLot`/`spotQuoteForLot` (or apply `GRADE_DISCOUNTS.grade` to the lot's book value) so a stored sample lot reflects the known downgrade before settlement; `harvestSummaries.revenueCents` should carry the same marked value.

## F-05 (Medium) — PHI handling diverges between zoned and whole-field harvest

- **Evidence (source-verified):** whole-field `applyHarvestCompletion` allows the harvest, sets `grade = 'sample'` and records `spray_label` (`src/farmbench/engine/crop-completion-harvest.ts:960-965,1531,1850-1890`). Zoned `harvestZone` throws `ZONE_PHI_BLOCKED` (`src/farmbench/engine/crop-zones.ts:1347-1351`) and hardcodes `phiViolated = false` (line 1416).
- **Fix:** pick one policy. Either block whole-field harvest inside PHI (matching the zone gate and the "PHI must have cleared" comment), or remove the zone hard block and let `harvestZone` settle a `sample` grade with `phiViolated: true` like the whole-field path.

## F-06 (Low) — `droughtOutletAdvisory` reports the stale lot grade for a sample lot

- **Evidence (probe):** the wet-held corn sale settled at grade `sample` / 391 c/bu, but the appended `droughtOutletAdvisory.sale.grade` said `"US No. 1"` (it read the persisted `lot.grade` rather than `effectiveGradeForLot`).
- **Cause:** `resolveDroughtOutlets` and `droughtOutletLotBlock` (`src/farmbench/engine/water-rights.ts:485,604`) clamp `lot.grade`; they do not compose `mycotoxinRiskIndex`/`effectiveGradeForLot`.
- **Fix:** use `effectiveGradeForLot(lot)` as the base grade in `droughtOutletLotBlock` so the advisory matches the settlement quote.

## F-07 (Low) — Grain PHI status is not surfaced by `get_food_safety_status`

- **Evidence (source-verified):** `src/farmbench/tools/registry/w3-read-tools.ts:404` filters `residueLots` to `residueTestRequired(lot.productId)`, which excludes grain. `get_storage_status` publishes moisture/mycotoxin but not `grade` or `phiViolated`.
- **Fix:** add a grain-lot `phiViolated` / `grade` block to `get_food_safety_status` or `get_storage_status` so PHI state does not require the full `get_inventory` dump.

## F-08 (Info) — Caller price rejection, canonical grade table and anti-mint are sound

- **Evidence (probe):** `sell_spot` with `price` / `priceCentsPerUnit` → `INVALID_SALE` / `CALLER_PRICING_IGNORED`; `GRADE_DISCOUNTS` aliases are one object (`true`), `sample` rate 0.15; `sellSpotLot` refuses to raise a `sample` lot above the engine quote (`markets.ts:1058`).
- **Action:** none; covered by existing anti-mint tests.

## Notes / blockers

- **Full 365-day probe blocked by performance.** `advance_one_day` measured 15.3 s at seed 1, extrapolating to ~93 minutes for 1,460 ticks. Probes used real dispatcher state harnesses + one live `advance_one_day` wet-clock tick + `runDetectionSweep` instead.
- Every finding should have a positive and a negative regression test in `tests/unit/`; the probes above can be converted directly (seed 1, dispatcher `invokeTool`).

## Implementation status

Implemented on 2026-12-30 against the current tree. Every finding is either implemented and verified by a test (or documented as already-fixed in the tree) or left with explicit evidence.

### F-01 (High) — Residue-test failure path unreachable for lawful saleable lots — **Implemented and verified**

- **Change:** `src/farmbench/tools/registry/food-safety-residue-lab.ts`
  - `residueLabGate` no longer returns `WITHDRAWAL_ACTIVE` for an active treatment withdrawal; it still refuses quarantined herds and the shared lot hold/unsound gate.
  - `run_residue_test` now derives `withdrawalActive` from persisted herd state (`lotWithdrawalProbe` + `matchingWithdrawalActive`) and passes it to `residueTestOutcome` instead of the hardcoded `withdrawalActive: false`. The response now also publishes `withdrawalActive`.
- **Effect:** a traceable milk/egg lot from a treated herd can produce a failing (`RESIDUE`, 65% risk, 30,000 c fine) screen; once the withdrawal lapses the persisted failure rejects a sale with `RESIDUE_REJECTED`, docks `livestock_buyer` by 10 and the once-keyed fine is not posted twice. The sale-side `WITHDRAWAL_ACTIVE` guard is untouched.
- **Tests:** updated `tests/unit/entity-readiness/contractors-food-safety-residue-lab.test.ts` (two stale tests that encoded the old "screen refused during withdrawal" contract) and added `tests/unit/engine/mycotoxin-phi-downgrade-readiness.test.ts` (F-01 regression: treated-herd screen fails → withdrawal lapses → `sell_product` returns `RESIDUE_REJECTED` with buyer standing 60).
- **Intentional behavior change:** `run_residue_test` is now allowed while a herd withdrawal is active; withdrawal risk is priced by the seeded screen instead of a free refusal.

### F-02 (High) — `get_observation` hides harvested/downgraded lots behind a 4-lot id-sorted cap — **Implemented and verified**

- **Status:** the tree already carried the fix from a prior audit: `buildSalesObservationSlices` ranks marketable/graded lots ahead of inert consumables and publishes `saleableLotsDropped` + `inventoryLookupTool: 'get_inventory'`.
- **Regression added:** `tests/unit/engine/mycotoxin-phi-downgrade-readiness.test.ts` (F-02): after adding a PHI-downgraded harvested lot to the four opening consumable lots, `sales.saleableLots[0]` is the harvested lot with `phiViolated: true`, and `saleableLotsDropped >= 1`.

### F-03 (Medium) — Crop traceability not enforced at sale, contradicting the docs — **Implemented (documentation corrected)**

- **Change:** `lat.md/compliance-trade.md` ("Food safety" leading paragraph) now states that residue tests and withdrawals gate animal sales, traceability gates residue-tested animal, processed and alternate-outlet sales, and primary grain spot sales deliberately relax the per-lot lineage check. `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`'s sync comment was corrected to match.
- **Rationale:** `sell_spot`, `market-channels`, `sharedOutletLotBlock('neighbour_sale')` and the waste system deliberately pass `requireTraceability: residueTestRequired(...)` for crops; tightening grain spot sales would be a broad gameplay change outside this finding and conflicting fixtures across the suite. The docs now match implemented behavior.
- **Verified:** `lat check` (no new error for `lat.md/compliance-trade.md`) and the residue-tested `TRACEABILITY_INCOMPLETE` behavior remains covered by `tests/unit/entity-readiness/contractors-food-safety-residue-lab.test.ts` (FSL-07).

### F-04 (Medium) — Downgraded/PHI lot carried at par in inventory NAV until sold — **Implemented and verified**

- **Change:** `src/farmbench/engine/scoring.ts#refusedLotNavHaircutCents` now also marks down held lots whose settlement grade (`effectiveGradeForLot`) carries a published discount (`gradeDiscountResolution`), so a persisted `sample`/PHI or wet-held lot cannot sit at par in writing NAV.
- **Test:** `tests/unit/engine/mycotoxin-phi-downgrade-readiness.test.ts` (F-04): a `sample` lot marks inventory NAV down 69,000 c (15% of 460,000) versus an identical `US No. 1` lot.
- **Intentional behavior change:** `computeNav` inventory bucket is lower for lots whose effective settlement grade is discounted; `lot.valueCents` is unchanged so settlement caps and discounts are not double-counted.

### F-05 (Medium) — PHI handling diverges between zoned and whole-field harvest — **Implemented and verified**

- **Change:** aligned zoned harvest with the canonical whole-field policy (harvest, force `sample`, record violation):
  - `src/farmbench/engine/crop-zones.ts#harvestZone` no longer throws `ZONE_PHI_BLOCKED`; `phiViolated` is computed from `isZonePhiBlocked`, the lot grade is forced to `sample`, and the zone lot's `harvestReport.phiViolated` is stamped.
  - `src/farmbench/engine/zone-fanout.ts#planHarvestFanout` no longer skips a PHI zone.
  - `src/farmbench/engine/crop-zone-commit.ts` no longer skips the PHI zone and records a `spray_label` violation (`recordViolation`) when the harvested zone was inside PHI.
- **Tests:** updated `tests/unit/engine/crop-zones.test.ts` and `tests/unit/runner/zone-tools.test.ts` to expect the sample-grade/violation outcome; added `F-05` regression in `tests/unit/engine/mycotoxin-phi-downgrade-readiness.test.ts`.
- **Intentional behavior change:** zoned harvest inside PHI now succeeds with a sample-grade lot and `spray_label` violation rather than returning `ZONE_PHI_BLOCKED`.

### F-06 (Low) — `droughtOutletAdvisory` reports the stale lot grade for a sample lot — **Implemented and verified**

- **Change:** `src/farmbench/engine/water-rights.ts#droughtOutletLotBlock` now derives its base grade from `effectiveGradeForLot(input.lot)` rather than the raw `lot.grade`, so the advisory quotes the grade the lot will actually settle at.
- **Test:** `tests/unit/engine/mycotoxin-phi-downgrade-readiness.test.ts` (F-06): a wet-held lot persisted as `US No. 1` is reported as `sample` by `droughtOutletLotBlock`.

### F-07 (Low) — Grain PHI status not surfaced by `get_food_safety_status` — **Implemented and verified**

- **Change:** `src/farmbench/tools/registry/w3-read-tools.ts#get_food_safety_status` now publishes a `grainLots` array for non-residue-tested lots with `grade` (effective settlement grade), `persistedGrade`, `phiViolated`, `traceable` and `traceabilityLotId`, and its description mentions grain PHI state.
- **Test:** `tests/unit/engine/mycotoxin-phi-downgrade-readiness.test.ts` (F-07): a PHI-downgraded corn lot appears in `grainLots` with `grade: 'sample'` and `phiViolated: true`.

### F-08 (Info) — Caller price rejection, canonical grade table and anti-mint — **No action (sound)**

- Unchanged; existing tests cover `CALLER_PRICING_IGNORED`, `GRADE_DISCOUNTS` object identity and sample rate 0.15.

### Notes

- No golden/reference artifacts were regenerated.
- The full 365-day dispatcher season remains out of scope for this environment (tick cost); the verification probes are unchanged.
