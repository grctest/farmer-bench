# Stage 1 — Position authority

Verifies contracts, quantity and entry price come from state and catalog, never a caller mark.

| Claim | Evidence | Class |
|---|---|---|
| Position tool exposed | `tools/registry/markets.ts#buy_futures:869` opens a position using catalog contract terms and the engine mark | source-verified |
| Mark from state | `engine/market-system.ts#markFuturesToMarket:1415-1442` computes `futuresMarkPriceCents(market, position, year, day)` | source-verified |
| Entry price persisted | `position.entryPriceCents` used in unrealized P&L at `enforceFuturesMaintenance:997-1000` | source-verified |
| Caller price ignored | `lat.md/enterprise-economics.md#Options and negotiation` states caller marks never enter premium/margin math | committed-artifact |
| Non-bushel position refused at expiry | `settleExpiredFutures:1467-1489` rejects ornamental crops with a named code and no fabricated cash | source-verified |

**Trace:** `buy_futures` → `market.positions[]` → engine mark at Night → floor check.
**Verdict:** PASS.
