# Findings and fixes - futures curve

Ranking: Critical / High / Medium / Low. All findings are source-verified unless marked otherwise.

Enhancement pass (source re-verification, no probe): 7 confirmed, 0 corrected, 0 invalidated,
0 new.

## F10-01 - Same-instant round trip mints cash (entry quote vs convergent mark)

- **Severity:** Critical (money mint)
- **Evidence class:** source-verified arithmetic (no runtime probe)
- **Location:** `src/farmbench/engine/markets.ts:641-657` (quote), `:680-692` (mark); entry `src/farmbench/tools/registry/markets.ts:1083-1090`; exit `registry/markets.ts:1216-1221`; Night mark `src/farmbench/engine/market-system.ts:1725-1756`
- **Why it matters:** entry prices the contract at `E = S * r * (1 + cD)`, but an immediate exit prices it at `M = S + (E - S) * min(1, D/120)`. A short round trip yields `(E - S) * (1 - w) * qty > 0` whenever `E > S` and `D < 120`, with no market risk, no fee and margin fully returned. The reverse trade loses the same amount for a long. This is a free-money loop, not a carry trade.
- **Exact fix:** use one price authority. In `futuresMarkPriceCents`, return `futuresQuoteCents(market, position.crop, position.expiryDay, day, yearIndex, position.expiryYearIndex)` and drop the `weight` blend; that quote already equals spot on the expiry day. If a distinct convergence shape is wanted, anchor it to days **since entry**, never to days remaining against an unadjusted entry.
- **Positive regression:** open short at `D = 60`, spot unchanged, close same day -> P&L 0 within one cent per bushel.
- **Negative regression:** hold that short 60 days with unchanged spot -> the position realizes the positive carry, and a long realizes the mirror loss; total across both is zero.

Re-verified: quote `markets.ts:616-658`, mark `:664-693`, entry `registry/markets.ts:1083-1090`,
exit `:1216-1227` (source-verified). The arithmetic `short P&L = (E - S)(1 - w)` holds for
`E > S` and `w = min(1, remaining/120) < 1`; with no fee and margin returned it is a repeatable
mint, not a one-off.

Fix assessment: Valid as written. Shared consumers: the Night mark feeds maintenance calls
and forced liquidation (`market-system.ts:1219-1314`) and the observation slice
(`observe-views.ts:887-905`), so changing the mark authority changes call/liquidation timing
and must be re-regressed with the margin report's scenarios, not only the round trip.

## F10-02 - Curve read prices a different contract year than `buy_futures`

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/quotes.ts:190-191` vs `src/farmbench/tools/registry/markets.ts:1071-1074`, `:1140-1143`
- **Why it matters:** a delivery day earlier than today is quoted in the current year by the read tool but traded in the next year by `buy_futures`. The displayed curve can misprice a near contract.
- **Exact fix:** derive `quoteExpiryYearIndex` with the same rule in both places and return it in the curve row.
- **Positive regression:** on day 200, `get_futures_curve` for delivery day 30 equals `buy_futures`'s quote for day 30.
- **Negative regression:** future delivery days keep the current year.

Re-verified: `quotes.ts:185-192` always passes `state.clock.yearIndex` as the delivery year;
`registry/markets.ts:1071-1074` bumps a past delivery day to the next year (source-verified).

Fix assessment: Valid as written.

## F10-03 - No futures/option exchange fee or margin interest

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/calibrated-finance.ts:31-45`; `src/farmbench/tools/registry/markets.ts:1047-1265`; `advanced-systems.ts:1186-1330`
- **Why it matters:** frictionless trading exaggerates carry, hides the loss on the long side and leaves F10-01 profitable. It also makes the option book free to run.
- **Exact fix:** add fee bands for futures/options per contract and post them on open/close/roll/settle; optionally accrue margin interest.
- **Positive regression:** a same-day round trip has a strictly negative cash result from fees alone.
- **Negative regression:** a held hedge's settlement principal is unchanged.

Re-verified: `calibrated-finance.ts:31-45` scopes `CONTRACT_FEE_BANDS` to forward-family
contracts; the futures handlers (`registry/markets.ts:1047-1265`,
`advanced-systems.ts:1186-1330`) post only margin and P&L (source-verified).

Fix assessment: Valid as written. Collision: F10-06 (bid/ask) and the margin report's F09-04
propose overlapping friction - one futures-fee owner should implement all three so a round
trip is not charged twice.

## F10-04 - Roll reports a phantom spread and stamps the new mark at entry

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/advanced-systems.ts:1226-1255`, `:1290-1302`
- **Why it matters:** `spreadCents = (entryPriceCents - exitPriceCents) * qty * direction` mixes the quote and the convergent mark, so the reported roll yield includes the F10-01 gap. Stamping `markCents: entryPriceCents, unrealizedCents: 0` hides it until the next Night.
- **Exact fix:** after F10-01, compute the spread from the two quotes and leave the mark to the Night pass.
- **Positive regression:** rolling a short from 30 to 90 days reports the quote difference.
- **Negative regression:** rolling to the same delivery day reports zero.

Re-verified: `advanced-systems.ts:1226-1255` (exit at mark, entry at quote,
`spreadCents = (entry - exit) * qty * direction`), `:1291-1302` (`markCents: entryPriceCents`,
`unrealizedCents: 0`) (source-verified).

Fix assessment: Valid as written, but it depends on F10-01; apply them together or the
reported spread stays phantom.

## F10-05 - Carry and convergence constants are unregistered

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/markets.ts:135-139`; absent from `src/farmbench/catalog/provisional.ts:53` and `src/farmbench/catalog/source-register.ts:63`
- **Why it matters:** other provisional engine numbers are inventoried and calibration-banded; these market-shape parameters are not, so drift is invisible to the provenance gates.
- **Exact fix:** register `futures-carry-bps-per-day` and `futures-convergence-days` in both registers with bands.
- **Positive regression:** the provenance report lists both ids.
- **Negative regression:** an unrelated constant stays unchanged.

Re-verified: `markets.ts:135-139`; grep over `src/farmbench/catalog` for `futures|carry|convergence`
finds no register entry (source-verified).

Fix assessment: Valid as written.

## F10-06 - No bid/ask spread or slippage on futures

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/markets.ts:1047-1265`
- **Why it matters:** one quote is used for both sides, so even after F10-01 a market-maker spread is absent; this is part of why the round trip is free.
- **Exact fix:** add a half-spread to entry (pay ask, receive bid) or include it in the fee band.
- **Positive regression:** a round trip at an unchanged quote loses the spread.
- **Negative regression:** settlement at expiry is unaffected.

Re-verified: one quote serves entry (`registry/markets.ts:1083-1090`) and both settlement
legs (`:1216-1227`, `advanced-systems.ts:1226-1239`); no spread or slippage term exists
(source-verified).

Fix assessment: Valid as written; overlaps F10-03 - pick one owner for all futures friction.

## F10-07 - Scripted evidence does not exercise carry or roll

- **Severity:** Low
- **Evidence class:** source-verified (runner source)
- **Location:** `src/farmbench/runner/scripted.ts:1116-1133`
- **Why it matters:** the only futures scenario opens and closes on one day; the curve across days and `roll_futures` have no committed end-to-end evidence.
- **Exact fix:** add the scripted curve/roll scenario described in stage 8.
- **Positive regression:** it observes a nonzero carry P&L with the expected sign.
- **Negative regression:** a same-day round trip observes zero.

Re-verified: `runner/scripted.ts:1116-1133` opens a 100 bu long at delivery day 200 and closes
it the same day; no roll step exists (source-verified).

## Severity counts

Critical 1, High 0, Medium 3, Low 3.

## Enhancement pass summary

Re-verified against current source on 2026-12-08; no dispatcher probe was run.

| ID | Disposition |
| --- | --- |
| F10-01 | Confirmed (Critical) |
| F10-02 | Confirmed (Medium) |
| F10-03 | Confirmed (Medium) |
| F10-04 | Confirmed (Medium) |
| F10-05 | Confirmed (Low) |
| F10-06 | Confirmed (Low) |
| F10-07 | Confirmed (Low) |

Counts: 7 confirmed / 0 corrected / 0 invalidated / 0 new.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-FUTURES-MARK` - Futures mark uses the entry quote (single price authority). Source: `engine/markets.ts; tools/registry/markets.ts; engine/market-system.ts`. Test: `tests/unit/engine/enh-futures-mark.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
