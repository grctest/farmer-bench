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

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **position authority**, the current source is fully functional at the source-wiring level: `engine/market-system.ts#depositFuturesMargin/#FUTURES_MARGIN_ENABLING_TOOL/#FUTURES_MARGIN_CURE_DAYS/#futuresMaintenanceFloorCents/#settleExpiredFutures`, `tools/registry/markets.ts:1145`, `engine/credit.ts#lenderStandingTermFactor`, `engine/scoring.ts#computeNav`. The entity-level caveat (CLN-01 (Overdraft distress fee compounds nightly) SM-03 (Advertised NAV delta does not match `computeNav`)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
