# Stage 3 — Floor

Verifies the standing-aware maintenance floor triggers a call only when equity is below it.

| Claim | Evidence | Class |
|---|---|---|
| Floor helper | `engine/market-system.ts#futuresMaintenanceFloorCents:968-977` = notional × maintenance rate × standing factor | source-verified |
| Standing widens floor | `getReputationScore(state, COUNTERPARTY.processor)`; factor `1 + (50 − score)/500` so poor standing cannot defer a call | source-verified |
| Deterministic mark input | `enforceFuturesMaintenance:988-995` uses `position.markCents ?? futuresMarkPriceCents(...)` | source-verified |
| Equity test | `:996-1002` computes `equity = marginCents + unrealized` and skips when `equity >= floor` | source-verified |
| Published constants | `_MAINTENANCE_MARGIN_RATE` alias in `engine/markets.ts` forwards the engine value (`lat.md/finance.md`) | source-verified, committed-artifact |

**Trace:** Night mark → `futuresMaintenanceFloorCents` → equity comparison → liquidation or no-op.
**Verdict:** PASS.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **floor**, the current source is fully functional at the source-wiring level: `engine/market-system.ts#depositFuturesMargin/#FUTURES_MARGIN_ENABLING_TOOL/#FUTURES_MARGIN_CURE_DAYS/#futuresMaintenanceFloorCents/#settleExpiredFutures`, `tools/registry/markets.ts:1145`, `engine/credit.ts#lenderStandingTermFactor`, `engine/scoring.ts#computeNav`. The entity-level caveat (CLN-01 (Overdraft distress fee compounds nightly) SM-03 (Advertised NAV delta does not match `computeNav`)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
