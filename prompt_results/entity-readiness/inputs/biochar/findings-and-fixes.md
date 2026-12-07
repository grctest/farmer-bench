# Findings and fixes — biochar

Ranked Critical / High / Medium / Low. Every finding is source-verified unless stated.

---

## BC-01 — Purchased biochar inventory is never consumed by the application tool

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
- **Why it matters:** `applySoilAmendment` charges the catalog price (`:91-100`, `:239-245`); `AMENDMENT_PROFILES[].costCentsPerAcre` is never read. Two literals can silently diverge and the profile value misleads readers.
- **Exact fix:** delete `costCentsPerAcre` from `AMENDMENT_PROFILES`, or make the catalog the single source and assert equality at load time.
- **Positive regression:** catalog price change for `biochar` changes the charge with no other edit.
- **Negative regression:** a unit test asserts `AMENDMENT_PROFILES` has no price field (or equals the catalog).

## BC-03 — Biochar does not reach water-balance / leaching authorities; prompt note is stale

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/soil.ts:492-515` `nitrateLeachingKgHa`, `:1369-1377` `coverFractionForField`; contrast `agronomy.ts:2004-2009`
- **Why it matters:** The input's water-holding benefit is applied only as a `waterQuality` multiplier. Infiltration/runoff and nitrate leaching never read amendment state, so the claimed "live soil-effect authorities for long-duration amendments" is not true of current source. The 0 N credit also means biochar cannot reduce leaching through the N pool.
- **Exact fix:** either wire `amendmentWaterFactor` into `runoffForField`/`coverFractionForField` (as a bounded uplift) and credit retained water in `nitrateLeachingKgHa`, or correct the design note to state biochar only affects the quality product.
- **Positive regression:** a field with active biochar shows higher cover/infiltration and lower drainage-driven nitrate loss than an identical unamended field.
- **Negative regression:** with no amendment, both helpers return byte-identical results to today.

## BC-04 — Active-amendment window is inclusive at both ends (731 days)

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/soil-amendments.ts:200-209` `isActiveAmendment` (`now <= amendmentEndOrdinal`)
- **Why it matters:** A 730-day duration remains active on the 730th day after application (731 calendar days), disagreeing with the documented 730-day span and the N-credit amortisation window (`crop-nutrients.ts:52-56`).
- **Exact fix:** use `now < amendmentEndOrdinal` (or subtract one from the end ordinal consistently in both `isActiveAmendment` and `amendmentNitrogenCreditPerTick`).
- **Positive regression:** at applied day 0, active on day 729, inactive on day 730.
- **Negative regression:** a legacy record without `durationDays` still falls back to `untilDay - appliedDay` unchanged.

## BC-05 — Thin observation surface (no inventory, window or remaining-duration)

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/soil-amendments.ts:46-76`; alerts `soil-amendments.ts:387-430`
- **Why it matters:** `get_amendment_status` omits amendment inventory, the application window and remaining days; the only expiry signal is a 30-day alert, and both alert kinds point at `apply_soil_amendment` with no distinction between "renew" and "stop stacking".
- **Exact fix:** add `inventoryUnits`, `inWindow`, `remainingDays` and a specific `enablingTool` per alert kind (`order_input` for expiry vs `apply_soil_amendment` for waste).
- **Positive regression:** status before delivery reports 0 inventory and `inWindow:false` at flowering.
- **Negative regression:** a field with no amendments still returns neutral factors and an empty record list.

## BC-06 — Third concurrent application is strictly dominated but still accepted

- **Severity:** Medium
- **Evidence class:** source-verified (arithmetic)
- **Location:** `src/farmbench/engine/soil-amendments.ts:263-278`, `:488-490`
- **Why it matters:** With `MAX_AMENDMENT_UPTAKE_FACTOR = 1.2`, `1.07³ = 1.225` is capped to 1.2, so a third biochar yields no extra uptake but costs 9,800¢/acre plus a 900¢/acre penalty. The agent is charged for nothing.
- **Exact fix:** refuse a new record when the field's combined factor is already at the cap (new code `UPTAKE_CAP_REACHED`), or make the penalty replace, not add to, the cost with an explicit warning.
- **Positive regression:** third concurrent biochar → `UPTAKE_CAP_REACHED`, no ledger entry.
- **Negative regression:** a second application (1.1449 < 1.2) still succeeds and raises the factor.
