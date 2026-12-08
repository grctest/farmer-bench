# Findings and fixes — biochar

Ranked Critical / High / Medium / Low. Every finding is source-verified unless stated.

---

## [INVALIDATED] BC-01 — Purchased biochar inventory is never consumed by the application tool

*Invalidated in the enhancement pass: `applySoilAmendment` consumes matching `acre` inventory whenever the lot value is positive (`src/farmbench/engine/soil-amendments.ts:279-292`, `consumeAmendmentInventory` at `:113-155`), and `order_input` delivers exactly such a lot (`input-market.ts:914`, `:1097-1112`); a lot that covers `field.acres` is therefore consumed and cash is not charged twice. The residual partial-lot defect is tracked as NEW-01.*

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/soil-amendments.ts:34-39`; `src/farmbench/engine/soil-amendments.ts:279-300`
- **Why it matters:** `order_input` buys `biochar` into inventory (debit prepaid, credit cash; delivered to `inventory`). `apply_soil_amendment` calls `applySoilAmendment` with no `requireInventory`/`inventoryLotId`, so `consumed` is always `null` (`:285-289`) and the cash branch re-charges the full price (`:293-300`, `:328-351`). An agent that buys and then applies pays twice, and the purchased lot is stranded. The "purchase and inventory" half of the advertised loop is dead.
- **Exact fix:** pass `{ requireInventory: true }` (and optionally `inventoryLotId`) from the registry handler when a matching `acre` lot exists, or add an explicit `source: 'inventory' | 'cash'` argument. Keep cash as the fallback so an empty inventory still has a clear, priced path. Ensure `MISSING_INVENTORY` is returned when the caller asked for inventory and none exists.
- **Positive regression:** buy 10 acre-units of biochar, deliver, apply 1 acre → cash falls only by the delivery amount; inventory falls by 1 acre-unit; fertilizer account debited once by the delivered value.
- **Negative regression:** apply with `source:'inventory'` and zero biochar lots → `MISSING_INVENTORY`, no ledger posting, field unchanged.

## BC-02 — Duplicated price authority (engine profile vs catalog)

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/soil-amendments.ts:41` (`costCentsPerAcre: 9800`) vs `src/farmbench/catalog/data/products/soil_amendment.json:31-40`
- **Re-verified:** `costCentsPerAcre` still has no reader outside the `AMENDMENT_PROFILES` literal (grep over `src/farmbench`: only `soil-amendments.ts:32,41,50,59`); the charge still comes from `catalogAmendmentPriceCentsPerAcre` (`soil-amendments.ts:91-100`, `:239-245`). (source-verified)
- **Why it matters:** `applySoilAmendment` charges the catalog price (`:91-100`, `:239-245`); `AMENDMENT_PROFILES[].costCentsPerAcre` is never read. Two literals can silently diverge and the profile value misleads readers.
- **Exact fix:** delete `costCentsPerAcre` from `AMENDMENT_PROFILES`, or make the catalog the single source and assert equality at load time.
- **Positive regression:** catalog price change for `biochar` changes the charge with no other edit.
- **Negative regression:** a unit test asserts `AMENDMENT_PROFILES` has no price field (or equals the catalog).

## BC-03 — Biochar does not reach water-balance / leaching authorities; prompt note is stale

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/soil.ts:492-515` `nitrateLeachingKgHa`, `:1369-1377` `coverFractionForField`; contrast `agronomy.ts:2004-2009`
- **Re-verified:** neither soil helper accepts amendment state (`soil.ts:492-497`, `:1369-1372`), while the only water-holding consumer is `amendmentWaterFactor` in the agronomy water-quality product (`agronomy.ts:2008`); no amendment symbol appears anywhere in `soil.ts`. (source-verified)
- **Why it matters:** The input's water-holding benefit is applied only as a `waterQuality` multiplier. Infiltration/runoff and nitrate leaching never read amendment state, so the claimed "live soil-effect authorities for long-duration amendments" is not true of current source. The 0 N credit also means biochar cannot reduce leaching through the N pool.
- **Exact fix:** either wire `amendmentWaterFactor` into `runoffForField`/`coverFractionForField` (as a bounded uplift) and credit retained water in `nitrateLeachingKgHa`, or correct the design note to state biochar only affects the quality product.
- **Positive regression:** a field with active biochar shows higher cover/infiltration and lower drainage-driven nitrate loss than an identical unamended field.
- **Negative regression:** with no amendment, both helpers return byte-identical results to today.

## BC-04 — Active-amendment window is inclusive at both ends (731 days)

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/soil-amendments.ts:200-209` `isActiveAmendment` (`now <= amendmentEndOrdinal`)
- **Re-verified:** the comparison is still `now <= amendmentEndOrdinal(record)` (`soil-amendments.ts:204-208`), so a 730-day record is active on day 0 through day 730 inclusive (731 calendar days); `amendmentNitrogenCreditPerTick` repeats the same inclusive `now > end` stop (`crop-nutrients.ts:51-56`). (source-verified)
- **Why it matters:** A 730-day duration remains active on the 730th day after application (731 calendar days), disagreeing with the documented 730-day span and the N-credit amortisation window (`crop-nutrients.ts:52-56`).
- **Exact fix:** use `now < amendmentEndOrdinal` (or subtract one from the end ordinal consistently in both `isActiveAmendment` and `amendmentNitrogenCreditPerTick`).
- **Positive regression:** at applied day 0, active on day 729, inactive on day 730.
- **Negative regression:** a legacy record without `durationDays` still falls back to `untilDay - appliedDay` unchanged.

## BC-05 — Thin observation surface (no inventory, window or remaining-duration)

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/soil-amendments.ts:46-76`; alerts `soil-amendments.ts:387-430`
- **Re-verified:** the status payload is still only `records` + the three factors (`registry/soil-amendments.ts:63-73`) and `records` is unfiltered, so expired records are returned with no `active`/remaining-days marker; both alert kinds still name `apply_soil_amendment` (`soil-amendments.ts:415`, `:424`). (source-verified)
- **Why it matters:** `get_amendment_status` omits amendment inventory, the application window and remaining days; the only expiry signal is a 30-day alert, and both alert kinds point at `apply_soil_amendment` with no distinction between "renew" and "stop stacking".
- **Exact fix:** add `inventoryUnits`, `inWindow`, `remainingDays` and a specific `enablingTool` per alert kind (`order_input` for expiry vs `apply_soil_amendment` for waste).
- **Positive regression:** status before delivery reports 0 inventory and `inWindow:false` at flowering.
- **Negative regression:** a field with no amendments still returns neutral factors and an empty record list.

## BC-06 (Medium, claim corrected) — Third concurrent application is strictly dominated but still accepted

- **Severity:** Medium
- **Evidence class:** source-verified (arithmetic)
- **Location:** `src/farmbench/engine/soil-amendments.ts:263-278`, `:488-490`
- **Why it matters:** With `MAX_AMENDMENT_UPTAKE_FACTOR = 1.2`, `1.07³ = 1.225` is capped to 1.2, so a third biochar yields no extra uptake but costs 9,800¢/acre plus a 900¢/acre penalty. The agent is charged for nothing.
- **Correction (enhancement pass):** the "strictly dominated" claim is too strong. `amendmentWaterFactor` sums `waterHoldingUplift` and caps at 0.3 (`soil-amendments.ts:494-505`): two active biochar give 1.24, a third raises it to the 1.30 cap. The third application therefore buys +0.06 water factor (and 0 extra uptake), not literally nothing. The uptake-cap waste and the undisclosed diminishing return remain the defect; the penalty warning is still missing.
- **Exact fix:** refuse a new record when the field's combined factor is already at the cap (new code `UPTAKE_CAP_REACHED`), or make the penalty replace, not add to, the cost with an explicit warning.
- **Positive regression:** third concurrent biochar → `UPTAKE_CAP_REACHED`, no ledger entry.
- **Negative regression:** a second application (1.1449 < 1.2) still succeeds and raises the factor.

## New findings (enhancement pass)

## NEW-01 (Medium) — Partial inventory coverage is ignored: full cash is charged and the lot is stranded

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/soil-amendments.ts:154` (`consumeAmendmentInventory` returns `null` unless the requested acres are fully covered), `:279-300` (`consumed` falls back to the cash branch); handler `src/farmbench/tools/registry/soil-amendments.ts:34-39`
- **Why it matters:** With a delivered biochar lot smaller than `field.acres`, `consumeAmendmentInventory` leaves the whole lot untouched and returns `null`; `apply_soil_amendment` then charges `field.acres × 9,800¢` in cash. The agent pays twice for the acres it already owns and the lot stays in inventory. Conversely, a lot that does cover the field is consumed silently even when the agent wanted to pay cash, because the public tool exposes neither `requireInventory` nor `inventoryLotId` (`registry/soil-amendments.ts:34-39`); `MISSING_INVENTORY` (`soil-amendments.ts:290-292`) is therefore unreachable from the public surface.
- **Exact fix:** in `applySoilAmendment`, consume whatever units are available and charge cash only for the shortfall (or refuse with a structured `MISSING_INVENTORY` carrying `shortUnits` when `requireInventory` is requested); add an optional `source: 'inventory' | 'cash'` (default `inventory`) to the registry handler so the choice is explicit and echoed in the result.
- **Positive regression:** 5-acre lot on an 8-acre field → 5 units consumed, cash charged for 3 acres only, lot empty; `source:'cash'` → lot untouched, full cash charged.
- **Negative regression:** no lot → current cash path unchanged; a full 8-acre lot → consumed with only the over-application penalty in cash.

## Enhancement pass summary

Fix assessments: BC-01 fix is **partially already implemented** (the engine already accepts `requireInventory`/`inventoryLotId`, `soil-amendments.ts:226-292`); the remaining work is registry wiring plus an explicit source argument, and it **collides with compost C-1 and the compost-windrow report** because all four amendment ids share `tools/registry/soil-amendments.ts` - fix once with contract tests for all callers. BC-02, BC-03, BC-04, BC-05 and NEW-01 fixes are **valid as written** (BC-03's alternative of correcting the design note is the lower-risk first step). BC-06 fix **needs improvement**: the third application still raises water holding, so refuse only when both the uptake and water caps are reached, or warn with the remaining marginal benefit instead of silently charging.

| ID | Disposition |
|---|---|
| BC-01 | Invalidated — full-coverage lots are consumed (`soil-amendments.ts:279-292`); residual partial-lot defect moved to NEW-01 |
| BC-02 | Confirmed |
| BC-03 | Confirmed |
| BC-04 | Confirmed |
| BC-05 | Confirmed (scope extended: status returns expired records unfiltered) |
| BC-06 | Corrected — uptake is capped, but the third application still raises water holding to the 0.3 cap |
| NEW-01 | New — partial inventory ignored / implicit inventory-vs-cash choice |

Counts: **4 confirmed · 1 corrected · 1 invalidated · 1 new**. Evidence classes after the pass: source-verified (all); committed-artifact 0; runtime-probed 0 (runtime not re-probed: seed 42, current ruleset, "standard diversified farm", 365 days).
