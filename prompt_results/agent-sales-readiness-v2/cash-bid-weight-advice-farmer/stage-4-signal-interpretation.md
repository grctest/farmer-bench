# Stage 4 — Signal interpretation

Gate: **Fully functional**.

Can the agent combine bid and advice into a concrete sell decision for a
specific lot?

## Evidence matrix

| Item | Value |
|---|---|
| Public tool/action | `manage_markets action=bid` with `lotId` (`market-rhythm.ts:125-180`) |
| Handler | `spotQuoteForLot(state, lot.id)` then `cashBidCents(..., quote)` (`157-163`) |
| Engine mutation | none |
| Scheduler/Night caller | tool-only |
| Persisted state | lot inventory; herd weights |
| Observation/alert | `...quote`, `unit`, `bidCents`, `spotQuoteCentsPerUnit`, `spreadCentsPerUnit`, `bidBasis: 'lot-quote'`, `enablingTool: 'sell_spot'` |
| Ledger/NAV settlement | none, but names the settling tool |
| Source symbol | `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries` |
| Evidence | source-verified |

## Trace

For a named lot the bid is anchored to the authoritative `spotQuoteForLot`
rather than a raw market number, and the payload reports the spread between the
noisy bid and the settleable quote plus the `sell_spot` enabling tool
(`market-rhythm.ts:157-178`). Non-bushel lots are refused through
`bushelOnlyLotBlock` (`137-140`). The agent can therefore form a concrete
"sell this lot at this quote" decision. What it cannot do is execute *at the
bid* (stage 8).
