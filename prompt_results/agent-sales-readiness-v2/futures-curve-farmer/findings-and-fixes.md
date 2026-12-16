# Findings and fixes

Severity: **High** = blocks or mints value; **Medium** = reachable but wrong or
unobservable; **Low** = provenance/evidence debt.

## F1 (Low) — Futures fees are flat, not expiry-aware; `CONTRACT_FEE_BANDS` does not govern them

- **Where:** `src/farmbench/engine/markets.ts#EXCHANGE_FEE_BPS` /
  `#postExchangeFee`; `src/farmbench/engine/calibrated-finance.ts#CONTRACT_FEE_BANDS`
  (consumed by `src/farmbench/engine/marketing-contracts.ts`).
- **Observed:** the only fee on a futures entry/close is 1 bp of notional,
  independent of expiry. The calibrated fee bands price HTA/basis/min-price
  contract services instead. The prompt's expectation that expiry-specific
  quotes come with expiry-aware fees is not met.
- **Fix:** either add an expiry-keyed futures fee schedule applied at entry and
  close through the same once-keyed helper, or document flat futures fees and
  the contract-only scope of `CONTRACT_FEE_BANDS`.

## F2 (Low) — No atomic futures roll despite "roll" in the fee docs

- **Where:** `src/farmbench/tools/registry/markets.ts` (only `buy_futures`,
  `close_position`); `src/farmbench/engine/markets.ts#postExchangeFee` docstring
  ("open, close and roll").
- **Observed:** a roll is two dispatcher calls; each posts its own fee and
  notice. Carry still settles, but there is no single auditable roll record.
- **Fix:** add `roll_futures` (close + open in one handler) or fix the docstring.

## F3 (Low) — No committed curve-trade artifact

- **Where:** `docs/reference/scripted-year-baseline.json` lens set.
- **Observed:** the curve is deterministic and settles, but no artifact shows a
  carry trade's realized P&L net of fees.
- **Fix:** add a paired lens (short deferred vs. short spot) to
  `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`
  and regenerate the reference.

## Non-findings (checked, no defect)

- `get_futures_curve` exposes the term structure before entry.
- `buy_futures` prices `futuresQuoteCents`, not spot, and stores expiry.
- `futuresQuoteCents` differs by expiry (seasonal ratio + 0.6 bps/day carry) and
  converges to spot at expiry.
- Settlement marks by expiry through the shared helper.
- No caller-supplied curve price is accepted.
