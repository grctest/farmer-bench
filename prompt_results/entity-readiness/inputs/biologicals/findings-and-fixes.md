# Findings and fixes — biologicals

## BI-01 — Purchased biological inventory is never consumed by the application tool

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
- **Why it matters:** Only the catalog price is charged; the profile literals can drift and mislead.
- **Exact fix:** remove the profile price fields or assert equality at load.
- **Positive regression:** changing the catalog price changes the charge.
- **Negative regression:** a unit test asserts the profile carries no price.

## BI-03 — Short persistence windows are not matched to crop demand

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `soil-amendments.ts:54` (120 d), `:63` (60 d), `:478-491` (flat multiplier)
- **Why it matters:** `seed_treatment` lasts 60 days and mycorrhizal 120 days from application; there is no stage/demand gating, so an early application can expire before the crop's nutrient-uptake peak, and the agent gets no warning beyond the 30-day expiry alert. The benefit is also independent of whether the crop is nutrient-limited.
- **Exact fix:** scale or warn based on the stand's stage/expected peak demand at expiry (e.g. an alert when the window ends before `grain_fill`), or allow a documented re-application cadence.
- **Positive regression:** applying seed treatment at planting on a long-season corn crop raises an alert that it expires before grain fill.
- **Negative regression:** a 120-day mycorrhizal window spanning the peak shows no such alert.

## BI-04 — Overlapping prepaid and paid seed-treatment records can stack

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `soil-amendments.ts:439-475` (`recordPrepaidAmendment`) vs `:253-262` (idempotency keyed only on amendment id + clock stamp)
- **Why it matters:** The prepaid planting path and the paid apply tool can create two active `seed_treatment` records on the same field for the same season if invoked on different clock stamps; this is legal under the stack cap but may double-count the treatment's intent.
- **Exact fix:** treat an active `seed_treatment` as already satisfied by the prepaid record (single active record per id per crop year) or charge the second as an explicit re-application.
- **Positive regression:** planting treated seed then calling `apply_soil_amendment` for `seed_treatment` the same season returns a notice instead of a second record.
- **Negative regression:** a field with no prepaid treatment can still buy one paid record.

## BI-05 — Thin observation surface

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `registry/soil-amendments.ts:46-76`; `soil-amendments.ts:387-430`
- **Why it matters:** No inventory, window or remaining-days in status; alert enabling tool does not distinguish renewal from stopping a stack.
- **Exact fix:** add `inventoryUnits`, `inWindow`, `remainingDays`, and per-alert enabling tools.
- **Positive regression:** status shows 0 inventory and `inWindow:false` at flowering.
- **Negative regression:** no amendments → neutral factors, empty records.
