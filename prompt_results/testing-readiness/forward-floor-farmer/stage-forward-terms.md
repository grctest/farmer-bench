# Stage: forward terms, band clamp and receivable

## Evidence matrix

| Stage gate | Result | Evidence |
| --- | --- | --- |
| Exposed | yes | `FORWARD_TERM_BANDS` `src/farmbench/engine/calibrated-finance.ts:53-56`; `signForwardContract` `src/farmbench/engine/marketing-contracts.ts:404`. |
| Reachable | yes | `sign_forward_contract` tool dispatches to it (`tools/registry/markets.ts:558-594`). |
| Executed | source-verified, not re-probed | No dispatcher probe authorized. |
| Effective | yes | Floor and basis are clamped to the band; price is engine-derived. |
| Observable/recoverable | yes | `ignoredArgs` returned when a consumed argument was clamped (`marketing-contracts.ts:541,570-579`). |
| Settled/durable | yes | Contract terms persist on `market.contracts` (`marketing-contracts.ts:645-670`). |
| Repeatable/economical | yes | Band is a constant applied on every signing. |

## Per-stage trace

- Tool/schema: `sign_forward_contract`.
- Registration/availability: type must be forward/deferred_pay/hta/basis/
  min_price; caller `price`/`priceCents` rejected (`markets.ts:468-486`).
- Handler: `forwardOfferPriceCents(spotPrice)` is the engine quote
  (`marketing-contracts.ts:545`). For `min_price`, the caller floor is clamped
  to `offer ± floorBandBps/10_000` and echoed in `ignoredArgs` when changed
  (`:561-572`). For `basis`, the caller basis is clamped to
  `± basisMaxAbsCentsPerBu` and echoed (`:573-580`).
- Engine mutation: `priceCentsPerUnit` is the clamped/engine value; the stored
  contract carries it (`:645-654`).
- Scheduler/Night caller: `settleDueForwardContracts` pays at the stored
  engine price (`:812`).
- Persisted state/invariants: contract `priceCentsPerUnit`, `basisCentsPerUnit`.
- Observation/alert: `ignoredArgs` reported in the tool result.
- Ledger/NAV: no receivable can post above the clamped/engine price because the
  contract stores only the engine value.
- Source symbol file:line: `calibrated-finance.ts:53-56`;
  `marketing-contracts.ts:404-670`; `markets.ts:468-594`.
- Evidence class: source-verified.

## Conclusion

The band is the single authority and a forged floor/basis cannot set a payable
price. One argument-echo gap for non-matching contract types is F3 in
`findings-and-fixes.md`.
