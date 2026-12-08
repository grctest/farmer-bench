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
- **Re-verified (enhancement pass):** `optionMarginCallCents` still computes `underlying × quantity × pct/100 - postedMargin` with no strike or mark term (`src/farmbench/engine/options.ts:501-520`); settlement still posts the loss straight to `marketing`/`cash` with only a margin release and no payable leg (`src/farmbench/engine/financial-lifecycle.ts:94-131`; `src/farmbench/tools/registry/advanced-systems.ts:949-1006`). Futures keep their payable fallback (`lat.md/events-markets.md` "Contracts and futures"). (source-verified)

## F11-02 - Margin calls debit cash without a sufficiency check

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/market-system.ts:1903-1911`; `src/farmbench/engine/financial-lifecycle.ts:175-183`
- **Why it matters:** `postLedgerEntry` will credit cash into a negative balance; nothing refuses the call or returns a specific code. An agent can be pushed toward bankruptcy with no `INSUFFICIENT_FUNDS`/`MARGIN_CALL_UNCOVERED` signal and no shortfall accounting.
- **Exact fix:** check available cash; if short, book the uncovered part to `accounts_payable` (or force liquidation) and emit a specific notice with an enabling tool.
- **Positive regression:** a 100,000c call with 10,000c cash leaves cash at zero and books 90,000c payable (or liquidates).
- **Negative regression:** a fully funded call posts exactly once.
- **Re-verified (enhancement pass):** both postings still exist - `postOptionMarginCalls` (`src/farmbench/engine/market-system.ts:1888-1947`) and the finance-lifecycle loop (`src/farmbench/engine/financial-lifecycle.ts:155-208`) - and the market system still runs before the finance system (`src/farmbench/engine/systems.ts:207-229`). Neither checks available cash. (source-verified)

## F11-03 - Two Night passes post the same margin call; correctness depends on system order

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/market-system.ts:1888-1947`; `src/farmbench/engine/financial-lifecycle.ts:158-208`; order `src/farmbench/engine/systems.ts:207-229`
- **Why it matters:** both passes use 20% and the second nets `marginCents`, so today the second is zero. Reordering systems (which the codebase says changes run identity) or changing one rate would double-charge the same shortfall.
- **Exact fix:** keep one authority (e.g. remove the finance-lifecycle call) or key the call to a persisted per-day idempotency marker.
- **Positive regression:** after a call, a second pass in the same Night posts nothing regardless of order.
- **Negative regression:** a new shortfall on a later Night still posts.
- **Re-verified (enhancement pass):** both passes use maintenance 20% while posted margin is 15-18% of strike (`options.ts:186-199`, `:337-342`, `:501-520`), so the first pass normally charges the whole shortfall and the second finds zero. (source-verified)
- **Improved fix:** do not remove the whole `advanceFinancialLifecycles` call - it also settles expiries and releases margin. Remove only its margin-call loop (`financial-lifecycle.ts:155-208`) or gate it on a persisted per-position/per-day call key shared with `postOptionMarginCalls`. Regression to guard: expiry auto-settlement and margin release still run exactly once.

## F11-04 - No forced liquidation or cure window for short options

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/financial-lifecycle.ts:77-208`
- **Why it matters:** futures get a 3-night cure then liquidation; short options only get cash debits and are auto-settled at expiry. There is no way for the engine to reduce the risk and no deadline the agent can see.
- **Exact fix:** mirror `FUTURES_MARGIN_CURE_DAYS` and `enforceFuturesMaintenance` for options, with a `close_option`/buy-back path and notice.
- **Positive regression:** an uncovered short is bought back after the cure window.
- **Negative regression:** a cured short stays open.
- **Re-verified (enhancement pass):** `advanceFinancialLifecycles` still only settles expired options and debits margin; there is no cure counter, forced buy-back or `close_option` tool (`src/farmbench/engine/financial-lifecycle.ts:77-208`). (source-verified)

## F11-05 - `optionPremiumTotalCents` has no live caller

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/options.ts:165-184`
- **Why it matters:** a published helper is dead; the open path multiplies manually (`advanced-systems.ts:781`).
- **Exact fix:** call it from `open_option`, or remove it.
- **Positive regression:** the open premium equals the helper's result.
- **Negative regression:** unrelated helpers are unchanged.
- **Re-verified (enhancement pass):** `optionPremiumTotalCents` still has no caller in `src/farmbench` (only its definition at `src/farmbench/engine/options.ts:165-184`); `open_option` multiplies `position.premiumCentsPerUnit * quantity` itself (`advanced-systems.ts:781`). (source-verified)

## F11-06 - Time value is a fraction of the catalog premium, not notional

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/options.ts:91-107`, `:284-317`
- **Why it matters:** the sqrt-of-time shape is real, but its magnitude scales with an arbitrary catalog number rather than underlying or strike, so deep-ITM options retain time value.
- **Exact fix:** base time value on notional or on the excess over intrinsic, and clamp the total at or above intrinsic.
- **Positive regression:** a deep-ITM option's value is dominated by intrinsic.
- **Negative regression:** an OTM option still decays as `sqrt(remaining/total)`.
- **Re-verified (enhancement pass):** `optionTimeValueCents` still scales the stored `premiumCentsPerUnit` (which already contains intrinsic at open) by `sqrt(remaining/total) × volatility/100` (`src/farmbench/engine/options.ts:284-317`); the mark adds it to signed intrinsic (`:320-330`). (source-verified)

## F11-07 - Option premium/margin register rows are not read by the engine

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/catalog/provisional.ts:388-403`; `src/farmbench/catalog/source-register.ts:633-661`; engine uses catalog `premium_pct`/`margin_pct` (`src/farmbench/catalog/data/options/contracts.json`)
- **Why it matters:** the registers describe an "average" premium/margin that no engine path consumes, so band calibration checks a number the simulation does not use.
- **Exact fix:** either bind the engine to the registered averages or document the register rows as descriptive-only and derive bands from the catalog contracts.
- **Positive regression:** changing the registered average changes a calibration observation or is explicitly excluded.
- **Negative regression:** catalog contract pricing is unchanged.
- **Re-verified (enhancement pass):** the two register rows still exist (`src/farmbench/catalog/provisional.ts:387-404`; `src/farmbench/catalog/source-register.ts:632-663`), are still listed as required source constants (`source-register.ts:1576-1577`), and are still referenced only by calibration bands (`src/farmbench/validity/calibration-bands-late.ts:13,25`), not by an engine pricing path. (source-verified)

## F11-08 - Scripted evidence covers only a long option

- **Severity:** Low
- **Evidence class:** source-verified (runner source)
- **Location:** `src/farmbench/runner/scripted.ts:1135-1150`
- **Why it matters:** no committed scenario exercises a short, a margin call or an uncovered settlement.
- **Exact fix:** add the short-put scenario described in stage 8.
- **Positive regression:** it observes `OPTION_MARGIN_CALL` and a bounded settlement.
- **Negative regression:** a long option path still settles.
- **Re-verified (enhancement pass):** the committed `futures_options_settlement` scenario still opens only a long call (`contractId: 'opt-corn-call-dec'`, `side: 'long'`, strike 400, expiry 300) and settles it (`src/farmbench/runner/scripted.ts:1134-1150`). No short/margin-call scenario was found. (source-verified, committed-artifact)

## New findings (enhancement pass)

## NEW-01 - Caller-supplied positionId is not checked for uniqueness, so a duplicate id orphans a position

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/advanced-systems.ts:727-729` (id accepted from caller), `:896-907` (`settle_option` finds the first match by id); `src/farmbench/tools/input-schema-fallbacks.ts:136-146` (positionId is an admitted open_option key).
- **Why it matters:** the default id uses `positions.length + 1` and is unique because positions are never removed, but an explicit `positionId` that already exists is appended as a second position with the same id. `settle_option` always resolves the first one; once it is settled, the second is unreachable by id and returns `ALREADY_SETTLED` from the first match until expiry auto-settles it. Margin/mark reads also become ambiguous.
- **Exact fix:** reject a `positionId` that already exists (`DUPLICATE_POSITION`), or ignore the caller id and always use the sequence.
- **Positive regression:** opening with an existing id returns `DUPLICATE_POSITION` and mutates nothing.
- **Negative regression:** a fresh explicit id is still accepted and settle works.

## NEW-02 - `open_option` silently ignores caller `volatilityPct` and `exercise`

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/input-schema-fallbacks.ts:136-146` (keys admitted); `src/farmbench/tools/registry/advanced-systems.ts:746-748` (`ignoredArgs` lists only `IGNORED_SALE_PRICE_ARGS`), `:752-773` (`volatilityPct` is never passed to `openOptionPosition`; `exercise` is never read).
- **Why it matters:** the schema advertises both arguments, but neither changes anything and neither appears in `ignoredArgs`. An agent that passes `volatilityPct` to influence the premium or `exercise` to pre-set exercise gets no signal that it was discarded - the exact trust-boundary defect the prompt's caller-price stage is about.
- **Exact fix:** either honour them (pass `volatilityPct` into `openOptionPosition`, document `exercise` as settle-only) or add both to `ignoredArgs`/`IGNORED_SALE_PRICE_ARGS` and the tool description.
- **Positive regression:** passing `volatilityPct` either changes the quoted premium or is echoed in `ignoredArgs`.
- **Negative regression:** the default premium is unchanged when neither argument is supplied.

## Severity counts (enhanced)

Critical 0, High 1, Medium 3, Low 6.

## Enhancement pass summary

- F11-01 Confirmed (High) - Re-verified.
- F11-02 Confirmed (Medium) - Re-verified.
- F11-03 Confirmed (Medium) - Re-verified; fix improved to keep expiry settlement.
- F11-04 Confirmed (Medium) - Re-verified.
- F11-05 Confirmed (Low) - Re-verified.
- F11-06 Confirmed (Low) - Re-verified.
- F11-07 Confirmed (Low) - Re-verified.
- F11-08 Confirmed (Low) - Re-verified.
- NEW-01 New (Low) - duplicate caller position id.
- NEW-02 New (Low) - silently ignored open_option args.
- Fix dispositions: F11-01 Valid as written; F11-02 Valid as written; F11-03 Needs improvement; F11-04 Valid as written; F11-05 Valid as written; F11-06 Valid as written; F11-07 Valid as written; F11-08 Valid as written.
- Collisions: F11-01/F11-02/F11-03/F11-04 all touch short-option margin - land them as one change with one authority and one idempotency key. NEW-01 and NEW-02 touch `open_option` only. No collision with the other enh-090 reports.
