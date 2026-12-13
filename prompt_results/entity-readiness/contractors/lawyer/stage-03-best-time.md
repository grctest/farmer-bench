# Stage 3 - Best time to engage

Verdict: **Fully functional** for timing mechanics; freshness is enforced at the gate (unlike the accountant projection).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Six-day lag visible | `SPECIALISTS.lawyer.lagDays = 6` published in status | source-verified: `src/farmbench/engine/consultation.ts:69-76`; `src/farmbench/tools/registry/consultation.ts:188-215` |
| Lag enforced | reply resolves only at/after the arrival ordinal | source-verified: `consultation.ts:527-545` |
| Horizon guard | a reply crossing the year boundary is refused before charging | source-verified: `consultation.ts:419-433` |
| Freshness enforced at the gate | `contractReviewBlock` returns `CONSULT_STALE` when the review is past its expiry | source-verified: `consultation.ts:1289-1297` |
| Counterparty and terms visible before committing | negotiation status/counterparty reads and contract state are public | source-verified: `src/farmbench/engine/negotiation.ts:31-40`; `lat.md/compliance-trade.md` |
| Negotiation path reads the advice | the sale gates that consult it are in `markets.ts`/`market-channels.ts`, and negotiation settlement is un-gated (LAW-01) | source-verified: call-site search |

## Notes

- With the longest lag, the useful planning rule is to request at least six days before the sale/contract decision; the gate then enforces that the review is still fresh.
