# Findings and fixes - futures margin, mark-to-market and liquidation

Ranking: Critical / High / Medium / Low. No runtime probe was authorised; all findings are source-verified unless marked otherwise.

## F09-01 - Observation maintenance floor disagrees with enforcement

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/observe-views.ts:901-917` vs `src/farmbench/engine/market-system.ts:1110-1119`, `:1239-1245`
- **Why it matters:** the observation reports `marginCallRisk` from `entryPriceCents * quantityBu * 6%`, while Night uses `mark * quantityBu * 6% * standingFactor` against `marginCents + unrealized`. An agent can be warned (or reassured) wrongly, and `marginAssetCents` is an all-position total repeated per row.
- **Exact fix:** in the futures slice, call `futuresMaintenanceFloorCents(state, position, markCents)` and expose `marginCents` per position; drop the aggregate from each row or rename it `totalMarginAssetCents`.
- **Positive regression:** a position with `mark < entry` shows the same floor as Night enforcement.
- **Negative regression:** a low-standing counterparty must raise the observation floor, not leave it at 6%.

## F09-02 - Margin-call deadline is not cleared when equity recovers

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/market-system.ts:1241-1245`
- **Why it matters:** after a call, a recovering mark leaves `marginCallDeadlineDay` set. A later dip on or after that day liquidates immediately, without a fresh cure window, even though the position was healthy in between.
- **Exact fix:** when `equity >= floor`, strip `marginCallDeadlineDay` and `marginCallYearIndex` from the position.
- **Positive regression:** breach on day 10 (deadline 13), recovery on day 11, breach on day 12 -> a new deadline of 15, not liquidation.
- **Negative regression:** an unbroken breach still liquidates on day 13.

## F09-03 - Futures maintenance standing uses processor reputation

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/market-system.ts:1116` (`COUNTERPARTY.processor`)
- **Why it matters:** the floor is widened by the processor/buyer score, not a futures broker or clearing counterparty. Buying grain and hedging futures are different relationships, so standing can move the wrong way.
- **Exact fix:** introduce or use a broker/clearing counterparty key and read that reputation; mirror it in the option margin path.
- **Positive regression:** a bad processor rating does not change the futures floor.
- **Negative regression:** a bad broker rating still widens it.

## F09-04 - No futures commission, clearing fee or margin interest

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/calibrated-finance.ts:31-45` (comment: exchange-traded futures/options out of scope); `src/farmbench/tools/registry/markets.ts:1111-1165`
- **Why it matters:** a round trip is frictionless, which exaggerates carry and hedging economics and interacts with the curve mark inconsistency.
- **Exact fix:** add a futures fee band and charge it on open/close/roll, and (optionally) accrue margin interest.
- **Positive regression:** a same-day round trip has a negative net cash result.
- **Negative regression:** a held hedge still settles principal correctly.

## F09-05 - Caller price aliases are silently dropped by futures tools

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/markets.ts:1056-1109`, `:1199-1264`; aliases at `src/farmbench/engine/markets.ts:151-168`
- **Why it matters:** an agent that passes `priceCents` gets no `ignoredArgs` feedback, unlike `open_option`/`settle_option`.
- **Exact fix:** compute `IGNORED_SALE_PRICE_ARGS.filter((k) => input[k] !== undefined)` and return it.
- **Positive regression:** passing `markCents` returns it under `ignoredArgs`.
- **Negative regression:** an ordinary call returns an empty list.

## F09-06 - Scripted evidence never reaches maintenance or liquidation

- **Severity:** Low
- **Evidence class:** source-verified (runner source)
- **Location:** `src/farmbench/runner/scripted.ts:1116-1133`
- **Why it matters:** the only committed futures scenario opens and immediately closes; the call/liquidation branches have no end-to-end driver evidence.
- **Exact fix:** add the margin-call/liquidation scenario described in stage 8.
- **Positive regression:** the scenario observes a `MARGIN_CALL` notice then a `MARGIN_LIQUIDATION` notice and balanced ledger.
- **Negative regression:** a fully cured position is not liquidated.

## F09-07 - Margin-call deadline is absent from the observation slice

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/observe-views.ts:883-952`
- **Why it matters:** the deadline exists on the position and in notices, but the compact market slice omits it, so an agent reading only the slice cannot plan the cure.
- **Exact fix:** add `marginCallDeadlineDay`/`marginCallYearIndex` to the futures slice rows.
- **Positive regression:** a called position shows its deadline in the observation.
- **Negative regression:** an uncalled position omits it.

## Severity counts

Critical 0, High 0, Medium 3, Low 4.
