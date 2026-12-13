# Stage 8 - Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the whole signal layer cosmetic?

## Verdict

The bid/weight signal layer is read-only and does not itself settle value; the sale it points at does. That makes the signal layer **advisory rather than cosmetic** only if the agent can act on it, and the bid half cannot be captured (F03-1). No fixed-seed run was executed, so the realized numbers are not claimed.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Bid enters settlement | No consumer besides the tool | source-verified | **No - F03-1** |
| Weight advice enters settlement | No price/eligibility consumer | source-verified | **No - F03-2** |
| Sale path settles cash | `sell_spot`/`settle_elevator`/limit executor post ledger entries | source-verified | Pass |
| NAV sees the result | `scoring.ts#computeNav` reads cash and inventory | source-verified | Pass |
| Buyer standing moves on sale | `recordSaleReputation` | source-verified | Pass |
| Limit-order intent becomes settlement | `settleLimitOrdersNight` | source-verified | Pass |
| Fixed-seed realized proceeds | Requires a dispatcher run | not re-probed | Not verified |

## Trace

The signals are read-only: the bid is a noisy read of the close and the weight advice is a label with a tool hint. Cash, receivables, NAV and standing move only through the separate sale tools, which settle at engine quotes. An agent that reads a bid above the close and sells receives the close, so the signal cannot be converted into the value it appears to promise. A limit order is the one intent that does settle, and it settles at the quote rather than at the bid or the limit.

## Findings

- **F03-1 (High)**, **F03-2 (Medium)** - the signal layer has no settlement channel of its own.
