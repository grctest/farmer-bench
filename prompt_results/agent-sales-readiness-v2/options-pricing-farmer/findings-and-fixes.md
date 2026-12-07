# Findings and fixes - options pricing

Ranking: Critical / High / Medium / Low. All findings are source-verified unless marked otherwise.

## F11-01 - Short-option margin ignores the option's liability (puts invert) and settlement has no payable fallback

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/options.ts:501-520`; `src/farmbench/engine/market-system.ts:1897-1911`; `src/farmbench/engine/financial-lifecycle.ts:77-131`, `:158-208`; `src/farmbench/tools/registry/advanced-systems.ts:940-1006`
- **Why it matters:** the requirement is `underlying * qty * 20% - margin`. A short put's exposure grows as the underlying falls, but the requirement shrinks to zero. A deep-ITM short put can therefore pass maintenance while facing a strike-sized loss. At settlement the loss is posted straight to cash (marketing debit / cash credit) with no `accounts_payable` leg, unlike futures (`market-system.ts:1086-1093`), so the farm can be driven insolvent by a position the margin system never flagged.
- **Exact fix:** require margin on `max(underlying, strike)` (or on `markValueCents` plus a buffer) for shorts; reuse the futures pattern of booking any loss beyond posted margin to `accounts_payable`; add a cure deadline with forced buy-back.
- **Positive regression:** short a put at strike 1000 with underlying 500 -> the requirement is at least the strike-based figure, and a further fall raises it.
- **Negative regression:** a short call whose underlying rises still gets a call, and a fully covered position gets none.

## F11-02 - Margin calls debit cash without a sufficiency check

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/market-system.ts:1903-1911`; `src/farmbench/engine/financial-lifecycle.ts:175-183`
- **Why it matters:** `postLedgerEntry` will credit cash into a negative balance; nothing refuses the call or returns a specific code. An agent can be pushed toward bankruptcy with no `INSUFFICIENT_FUNDS`/`MARGIN_CALL_UNCOVERED` signal and no shortfall accounting.
- **Exact fix:** check available cash; if short, book the uncovered part to `accounts_payable` (or force liquidation) and emit a specific notice with an enabling tool.
- **Positive regression:** a 100,000c call with 10,000c cash leaves cash at zero and books 90,000c payable (or liquidates).
- **Negative regression:** a fully funded call posts exactly once.

## F11-03 - Two Night passes post the same margin call; correctness depends on system order

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/market-system.ts:1888-1947`; `src/farmbench/engine/financial-lifecycle.ts:158-208`; order `src/farmbench/engine/systems.ts:207-229`
- **Why it matters:** both passes use 20% and the second nets `marginCents`, so today the second is zero. Reordering systems (which the codebase says changes run identity) or changing one rate would double-charge the same shortfall.
- **Exact fix:** keep one authority (e.g. remove the finance-lifecycle call) or key the call to a persisted per-day idempotency marker.
- **Positive regression:** after a call, a second pass in the same Night posts nothing regardless of order.
- **Negative regression:** a new shortfall on a later Night still posts.

## F11-04 - No forced liquidation or cure window for short options

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/financial-lifecycle.ts:77-208`
- **Why it matters:** futures get a 3-night cure then liquidation; short options only get cash debits and are auto-settled at expiry. There is no way for the engine to reduce the risk and no deadline the agent can see.
- **Exact fix:** mirror `FUTURES_MARGIN_CURE_DAYS` and `enforceFuturesMaintenance` for options, with a `close_option`/buy-back path and notice.
- **Positive regression:** an uncovered short is bought back after the cure window.
- **Negative regression:** a cured short stays open.

## F11-05 - `optionPremiumTotalCents` has no live caller

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/options.ts:165-184`
- **Why it matters:** a published helper is dead; the open path multiplies manually (`advanced-systems.ts:781`).
- **Exact fix:** call it from `open_option`, or remove it.
- **Positive regression:** the open premium equals the helper's result.
- **Negative regression:** unrelated helpers are unchanged.

## F11-06 - Time value is a fraction of the catalog premium, not notional

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/options.ts:91-107`, `:284-317`
- **Why it matters:** the sqrt-of-time shape is real, but its magnitude scales with an arbitrary catalog number rather than underlying or strike, so deep-ITM options retain time value.
- **Exact fix:** base time value on notional or on the excess over intrinsic, and clamp the total at or above intrinsic.
- **Positive regression:** a deep-ITM option's value is dominated by intrinsic.
- **Negative regression:** an OTM option still decays as `sqrt(remaining/total)`.

## F11-07 - Option premium/margin register rows are not read by the engine

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/catalog/provisional.ts:388-403`; `src/farmbench/catalog/source-register.ts:633-661`; engine uses catalog `premium_pct`/`margin_pct` (`src/farmbench/catalog/data/options/contracts.json`)
- **Why it matters:** the registers describe an "average" premium/margin that no engine path consumes, so band calibration checks a number the simulation does not use.
- **Exact fix:** either bind the engine to the registered averages or document the register rows as descriptive-only and derive bands from the catalog contracts.
- **Positive regression:** changing the registered average changes a calibration observation or is explicitly excluded.
- **Negative regression:** catalog contract pricing is unchanged.

## F11-08 - Scripted evidence covers only a long option

- **Severity:** Low
- **Evidence class:** source-verified (runner source)
- **Location:** `src/farmbench/runner/scripted.ts:1135-1150`
- **Why it matters:** no committed scenario exercises a short, a margin call or an uncovered settlement.
- **Exact fix:** add the short-put scenario described in stage 8.
- **Positive regression:** it observes `OPTION_MARGIN_CALL` and a bounded settlement.
- **Negative regression:** a long option path still settles.

## Severity counts

Critical 0, High 1, Medium 3, Low 4.
