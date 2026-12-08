# Findings and fixes — biologicals

## [INVALIDATED] BI-01 — Purchased biological inventory is never consumed by the application tool

*Invalidated in the enhancement pass: `applySoilAmendment` consumes matching `acre` inventory whenever the lot value is positive (`src/farmbench/engine/soil-amendments.ts:279-292`, `consumeAmendmentInventory` at `:113-155`), and `order_input` delivers exactly such a lot (`input-market.ts:914`, `:1097-1112`); a lot that covers `field.acres` is consumed, so the cash branch does not always run. The residual partial-lot defect is tracked as NEW-01.*

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/soil-amendments.ts:34-39`; `src/farmbench/engine/soil-amendments.ts:279-300`
- **Why it matters:** `order_input` buys acre-units into inventory, but `apply_soil_amendment` calls `applySoilAmendment` without `requireInventory`, so the cash branch always runs and the delivered lot is stranded. Buying then applying double-charges.
- **Exact fix:** wire `requireInventory`/`inventoryLotId` (or a `source` argument) from the registry handler; keep a priced cash fallback.
- **Positive regression:** buy + deliver 10 units, apply 1 acre → cash falls once, inventory falls by 1, fertilizer debited once.
- **Negative regression:** `source:'inventory'` with no lot → `MISSING_INVENTORY`, no posting.

## BI-02 — Duplicated price authority

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `soil-amendments.ts:50`, `:59` (`costCentsPerAcre`) vs `catalog/data/products/soil_amendment.json:41-60`
- **Re-verified:** the two profile literals still have no reader outside `AMENDMENT_PROFILES` (grep over `src/farmbench` finds only `soil-amendments.ts:32,41,50,59`); the charge still uses `catalogAmendmentPriceCentsPerAcre` (`:91-100`, `:239-245`). (source-verified)
- **Why it matters:** Only the catalog price is charged; the profile literals can drift and mislead.
- **Exact fix:** remove the profile price fields or assert equality at load.
- **Positive regression:** changing the catalog price changes the charge.
- **Negative regression:** a unit test asserts the profile carries no price.

## BI-03 — Short persistence windows are not matched to crop demand

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `soil-amendments.ts:54` (120 d), `:63` (60 d), `:478-491` (flat multiplier)
- **Re-verified:** both persistence values are unchanged (`:54`, `:63`) and `amendmentUptakeFactor` is still a flat product while `isActiveAmendment` holds (`:478-491`); the only expiry signal is still the 30-day alert (`:379`, `:418-426`). (source-verified)
- **Why it matters:** `seed_treatment` lasts 60 days and mycorrhizal 120 days from application; there is no stage/demand gating, so an early application can expire before the crop's nutrient-uptake peak, and the agent gets no warning beyond the 30-day expiry alert. The benefit is also independent of whether the crop is nutrient-limited.
- **Exact fix:** scale or warn based on the stand's stage/expected peak demand at expiry (e.g. an alert when the window ends before `grain_fill`), or allow a documented re-application cadence.
- **Positive regression:** applying seed treatment at planting on a long-season corn crop raises an alert that it expires before grain fill.
- **Negative regression:** a 120-day mycorrhizal window spanning the peak shows no such alert.

## BI-04 — Overlapping prepaid and paid seed-treatment records can stack

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `soil-amendments.ts:439-475` (`recordPrepaidAmendment`) vs `:253-262` (idempotency keyed only on amendment id + clock stamp)
- **Re-verified:** the prepaid writer still dedupes only on `amendmentId + appliedYearIndex + appliedDay` (`:450-459`) and the paid path on the same tuple (`:253-262`), so different clock stamps stack; `MAX_ACTIVE_AMENDMENTS_PER_ID = 2` only adds the 900¢/acre penalty on the third (`:218`, `:263-275`). (source-verified)
- **Why it matters:** The prepaid planting path and the paid apply tool can create two active `seed_treatment` records on the same field for the same season if invoked on different clock stamps; this is legal under the stack cap but may double-count the treatment's intent.
- **Exact fix:** treat an active `seed_treatment` as already satisfied by the prepaid record (single active record per id per crop year) or charge the second as an explicit re-application.
- **Positive regression:** planting treated seed then calling `apply_soil_amendment` for `seed_treatment` the same season returns a notice instead of a second record.
- **Negative regression:** a field with no prepaid treatment can still buy one paid record.

## BI-05 — Thin observation surface

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `registry/soil-amendments.ts:46-76`; `soil-amendments.ts:387-430`
- **Re-verified:** the status payload is still only `records` + the three factors (`registry/soil-amendments.ts:63-73`), `records` is unfiltered (expired records have no active marker), and both alert kinds still name `apply_soil_amendment` (`soil-amendments.ts:415`, `:424`). (source-verified)
- **Why it matters:** No inventory, window or remaining-days in status; alert enabling tool does not distinguish renewal from stopping a stack.
- **Exact fix:** add `inventoryUnits`, `inWindow`, `remainingDays`, and per-alert enabling tools.
- **Positive regression:** status shows 0 inventory and `inWindow:false` at flowering.
- **Negative regression:** no amendments → neutral factors, empty records.

## New findings (enhancement pass)

## NEW-01 (Medium) — Partial inventory coverage is ignored: full cash is charged and the lot is stranded

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/soil-amendments.ts:154` (`consumeAmendmentInventory` returns `null` unless the requested acres are fully covered), `:279-300` (cash fallback); handler `src/farmbench/tools/registry/soil-amendments.ts:34-39`
- **Why it matters:** A delivered `mycorrhizal_inoculant`/`seed_treatment` lot smaller than `field.acres` is left untouched, and the tool charges the full acre price in cash; the agent pays twice for acres it already owns. A lot that fully covers the field is consumed silently even when the agent intended a cash purchase, because the handler exposes neither `requireInventory` nor `inventoryLotId`; `MISSING_INVENTORY` (`:290-292`) is unreachable publicly.
- **Exact fix:** consume available units and charge only the shortfall (or fail with `MISSING_INVENTORY` + `shortUnits` when `requireInventory` is set); add `source: 'inventory' | 'cash'` (default `inventory`) to the handler and echo it in the result.
- **Positive regression:** 5-acre lot on an 8-acre field → 5 consumed, cash for 3 acres; `source:'cash'` leaves the lot untouched.
- **Negative regression:** no lot → current cash path; full 8-acre lot → consumed with only any over-application penalty in cash.

## NEW-02 (Medium) — Prepaid seed-treatment record can exceed the 6-record cap and trip the invariant

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/soil-amendments.ts:439-475` (`recordPrepaidAmendment` checks only the same-day duplicate, never `MAX_AMENDMENTS_PER_FIELD`); `src/farmbench/engine/state/invariants-extra.ts:469-472` (`TypeError` when `amendments.length > MAX_AMENDMENTS_PER_FIELD`); caller `src/farmbench/engine/crop-completion.ts:1249-1255`
- **Why it matters:** A field that already holds 6 amendment records (reachable through 6 paid applications over the run; records are never pruned) and is then planted with a treated seed lot gets a 7th record from the prepaid path. The next `assertStateInvariants` throws `amendments on <field> exceed their cap`, i.e. a harness error caused by a normal planting action. The paid path refuses at the cap (`soil-amendments.ts:247-249`); the prepaid path has no equivalent guard.
- **Exact fix:** in `recordPrepaidAmendment`, refuse or recycle a slot when `records.length >= MAX_AMENDMENTS_PER_FIELD` (e.g. drop an expired record, or return a notice instead of writing), and add a regression test that plants treated seed on a capped field.
- **Positive regression:** 6-record field + treated seed → no 7th record, no invariant throw, a specific notice instead.
- **Negative regression:** 5-record field + treated seed → prepaid record written once and invariants pass.

## Enhancement pass summary

Fix assessments: BI-01 fix is **partially already implemented** at the engine seam (`soil-amendments.ts:226-292`); the remaining registry wiring plus explicit source argument **collides with compost C-1 and compost-windrow** (shared handler) - land once with contract tests. BI-02, BI-03, BI-04 and BI-05 fixes are **valid as written** (BI-03's demand-based warning belongs with BI-05's alert rewrite). NEW-01 and NEW-02 fixes are **valid as written**; NEW-02 should also add the invariant-reachability regression test.

| ID | Disposition |
|---|---|
| BI-01 | Invalidated — full-coverage lots are consumed (`soil-amendments.ts:279-292`); residual partial-lot defect moved to NEW-01 |
| BI-02 | Confirmed |
| BI-03 | Confirmed |
| BI-04 | Confirmed |
| BI-05 | Confirmed (scope extended: status returns expired records unfiltered) |
| NEW-01 | New — partial inventory ignored / implicit inventory-vs-cash choice |
| NEW-02 | New — prepaid record bypasses the record cap and can trip the invariant |

Counts: **4 confirmed · 0 corrected · 1 invalidated · 2 new**. Evidence classes after the pass: source-verified (all); committed-artifact 0; runtime-probed 0 (runtime not re-probed: seed 42, current ruleset, "standard diversified farm", 365 days).
