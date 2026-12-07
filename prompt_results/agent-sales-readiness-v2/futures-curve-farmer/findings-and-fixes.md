# Findings and fixes - futures curve

Ranking: Critical / High / Medium / Low. All findings are source-verified unless marked otherwise.

## F10-01 - Same-instant round trip mints cash (entry quote vs convergent mark)

- **Severity:** Critical (money mint)
- **Evidence class:** source-verified arithmetic (no runtime probe)
- **Location:** `src/farmbench/engine/markets.ts:641-657` (quote), `:680-692` (mark); entry `src/farmbench/tools/registry/markets.ts:1083-1090`; exit `registry/markets.ts:1216-1221`; Night mark `src/farmbench/engine/market-system.ts:1725-1756`
- **Why it matters:** entry prices the contract at `E = S * r * (1 + cD)`, but an immediate exit prices it at `M = S + (E - S) * min(1, D/120)`. A short round trip yields `(E - S) * (1 - w) * qty > 0` whenever `E > S` and `D < 120`, with no market risk, no fee and margin fully returned. The reverse trade loses the same amount for a long. This is a free-money loop, not a carry trade.
- **Exact fix:** use one price authority. In `futuresMarkPriceCents`, return `futuresQuoteCents(market, position.crop, position.expiryDay, day, yearIndex, position.expiryYearIndex)` and drop the `weight` blend; that quote already equals spot on the expiry day. If a distinct convergence shape is wanted, anchor it to days **since entry**, never to days remaining against an unadjusted entry.
- **Positive regression:** open short at `D = 60`, spot unchanged, close same day -> P&L 0 within one cent per bushel.
- **Negative regression:** hold that short 60 days with unchanged spot -> the position realizes the positive carry, and a long realizes the mirror loss; total across both is zero.

## F10-02 - Curve read prices a different contract year than `buy_futures`

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/quotes.ts:190-191` vs `src/farmbench/tools/registry/markets.ts:1071-1074`, `:1140-1143`
- **Why it matters:** a delivery day earlier than today is quoted in the current year by the read tool but traded in the next year by `buy_futures`. The displayed curve can misprice a near contract.
- **Exact fix:** derive `quoteExpiryYearIndex` with the same rule in both places and return it in the curve row.
- **Positive regression:** on day 200, `get_futures_curve` for delivery day 30 equals `buy_futures`'s quote for day 30.
- **Negative regression:** future delivery days keep the current year.

## F10-03 - No futures/option exchange fee or margin interest

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/calibrated-finance.ts:31-45`; `src/farmbench/tools/registry/markets.ts:1047-1265`; `advanced-systems.ts:1186-1330`
- **Why it matters:** frictionless trading exaggerates carry, hides the loss on the long side and leaves F10-01 profitable. It also makes the option book free to run.
- **Exact fix:** add fee bands for futures/options per contract and post them on open/close/roll/settle; optionally accrue margin interest.
- **Positive regression:** a same-day round trip has a strictly negative cash result from fees alone.
- **Negative regression:** a held hedge's settlement principal is unchanged.

## F10-04 - Roll reports a phantom spread and stamps the new mark at entry

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/advanced-systems.ts:1226-1255`, `:1290-1302`
- **Why it matters:** `spreadCents = (entryPriceCents - exitPriceCents) * qty * direction` mixes the quote and the convergent mark, so the reported roll yield includes the F10-01 gap. Stamping `markCents: entryPriceCents, unrealizedCents: 0` hides it until the next Night.
- **Exact fix:** after F10-01, compute the spread from the two quotes and leave the mark to the Night pass.
- **Positive regression:** rolling a short from 30 to 90 days reports the quote difference.
- **Negative regression:** rolling to the same delivery day reports zero.

## F10-05 - Carry and convergence constants are unregistered

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/markets.ts:135-139`; absent from `src/farmbench/catalog/provisional.ts:53` and `src/farmbench/catalog/source-register.ts:63`
- **Why it matters:** other provisional engine numbers are inventoried and calibration-banded; these market-shape parameters are not, so drift is invisible to the provenance gates.
- **Exact fix:** register `futures-carry-bps-per-day` and `futures-convergence-days` in both registers with bands.
- **Positive regression:** the provenance report lists both ids.
- **Negative regression:** an unrelated constant stays unchanged.

## F10-06 - No bid/ask spread or slippage on futures

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/markets.ts:1047-1265`
- **Why it matters:** one quote is used for both sides, so even after F10-01 a market-maker spread is absent; this is part of why the round trip is free.
- **Exact fix:** add a half-spread to entry (pay ask, receive bid) or include it in the fee band.
- **Positive regression:** a round trip at an unchanged quote loses the spread.
- **Negative regression:** settlement at expiry is unaffected.

## F10-07 - Scripted evidence does not exercise carry or roll

- **Severity:** Low
- **Evidence class:** source-verified (runner source)
- **Location:** `src/farmbench/runner/scripted.ts:1116-1133`
- **Why it matters:** the only futures scenario opens and closes on one day; the curve across days and `roll_futures` have no committed end-to-end evidence.
- **Exact fix:** add the scripted curve/roll scenario described in stage 8.
- **Positive regression:** it observes a nonzero carry P&L with the expected sign.
- **Negative regression:** a same-day round trip observes zero.

## Severity counts

Critical 1, High 0, Medium 3, Low 3.
