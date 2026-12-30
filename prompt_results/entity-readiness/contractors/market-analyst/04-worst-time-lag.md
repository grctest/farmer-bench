# Stage 4 — Worst time to engage and lag consequences

## Question

Does a request the day before a price spike, or after a supply shock has
already cleared, merely burn the 1-day lag and 50,000 ¢ fee? Can a request be
backdated? Can acting on a stale or low-accuracy report mint a guaranteed
profit?

## Result

Gate **Executed: pass** (no backdating). Gate **Effective: bounded**. Evidence
class: `source-verified`.

### No backdating

- `get_advice` reads only `state.clock.yearIndex` / `state.clock.day`; the
  closed schema has no `requestedAt`, `observedAt`, `claimDay` or `dueAt`
  property (`additionalProperties: false`), so a caller cannot set the date.
- `makePendingAdviceRequest` fixes `dueAt = addInfoDays(current, lagDays)` and
  `requestedAt = current`. A handler-level call passing `claimDay` /
  `observedAt` (as in the committed test) still yields `dueAt.day = 2`.
- `truthObservedAt` on the delivered signal is `request.requestedAt`, so the
  published observation date cannot be backdated either.

### Lag consequences are real

- The request-day truth is captured in `groundedValue`; the delivered signal is
  recomputed from that snapshot, not the delivery-day price. So advice
  requested before a spike reports the pre-spike price and cannot see the
  spike.
- Requesting after a supply shock has cleared returns a read of the current
  (already-shifted) price, with no new information; the 50,000 ¢ fee is still
  charged because the fee is charged at request, not at delivery.
- No refund or credit path exists for a request whose information turns out
  to be worthless (stage 8).

### Acting on a low-accuracy report cannot mint a guaranteed profit

- `adviceSalePriceMultiplier` caps the offset at
  `ADVICE_SALE_PRICE_CAP_BPS = 100` (1 %) in either direction. A noisy
  signal whose value is below the current engine quote *lowers* the sale
  price.
- `adviceBoundedMultiplier` clamps by `Math.max(-cap, Math.min(cap, drift))`;
  a caller cannot supply `capBps` (`supplied` is in state only and clamped
  again to `ADVICE_SALE_PRICE_CAP_BPS`).
- A stale signal is rejected (`STALE_ADVICE`); an unknown reference is
  rejected (`UNKNOWN_ID`); a crop mismatch is rejected
  (`ADVICE_SUBJECT_MISMATCH` in the `rejectionCode`).
- Basis advice is also bounded (`FORWARD_TERM_BANDS.basisMaxAbsCentsPerBu = 50`)
  and HTA advice is bounded by the same ±1 % multiplier on the delivery spot.

### Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Cannot backdate request | `info-advice.ts` schema + handler clock use | source-verified | pass |
| Request-day truth is snapshotted | `groundedValue`, `truthObservedAt` | source-verified | pass |
| Lag consumes the fee | fee charged at request, no refund path | source-verified | pass (as designed) |
| No guaranteed profit from a noisy roll | ±1 % cap in `adviceBoundedMultiplier` | source-verified | pass |
| Stale/low-accuracy signal is load-bearing | `adviceSaleDecision` / `adviceContractDecision` | source-verified | pass |

## Trace record

- Public tool: `get_advice`; consumers `sell_spot`, `sign_marketing_contract`,
  `price_hta`.
- Handler: `infoAdviceToolEntries` (guards before `postLedgerEntry`);
  `adviceSaleDecision`; `adviceContractDecision`.
- Engine mutation: `pendingAdviceRequests`; `deliveredSignals`.
- Night caller: `finance-system.ts#advanceAdviceNight`.
- Ledger/NAV: 50,000 ¢ debited to `professional_fees` and credited from
  `cash` at request.
- Evidence: `source-verified`; no runtime probe.

## Status

Passing. The 1-day lag is genuinely computed and the price cap prevents a
guaranteed gain, but there is no refund if the read becomes useless.

