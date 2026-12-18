# Verification record: futures margin → Night call → solvency

## Persona and evidence frame

- Fixed seed **1**, `standard` ruleset, default opening scenario, **365-day / 1,460-tick** horizon. Recorded as the audit frame, **not executed**.
- Persona: an AI agent auditing one narrow seam through the public tool surface; source-first, current code authoritative.
- **No seed-1 or reference profitability claim is used** to prove this seam. No fixed-seed dispatcher probe was run (not authorized); runtime behavior was **not re-probed**.

## Method

- **Source-first static audit**: read design docs first (`lat.md/finance.md`, `finance-night.md`, `enterprise-economics.md#Options and negotiation`, `scoring.md`, `events-markets.md#Contracts and futures`, `tools.md`, `tool-plumbing.md`, `simulation.md`, `invariants.md`, `state-seams.md`, root `README.md`, `CHANGELOG.md`), then re-derived reality from `TOOL_REGISTRY` → schema/availability → handler → engine mutation → Night mark → observation → ledger/scoring → invariants.
- No `bun test`, no full check chain, no CI check, no live model/provider call. No source, test, catalog, config or `lat.md/` file was modified.
- Labels: **source-verified** for all current findings; **historical** only for the prior report in this folder (treated as lead, not status). No **runtime-probed** or **committed-artifact** success claim.

## What was checked and how

| Check | Result | Evidence class |
|---|---|---|
| `TOOL_REGISTRY` exposes `buy_futures`, `close_position`, `deposit_futures_margin`, mark reads | Pass — `markets.ts:1138-1414`, `quotes.ts:680-718` | source-verified |
| Deposit tool schema complete and provider-visible | Pass — `input-schema-fallbacks.json` key set `action/amount/amountCents/position/positionId`; no placeholder flag | source-verified |
| `futuresMaintenanceFloorCents` live and standing-aware | Pass — `market-system.ts:1231-1240` | source-verified |
| `futuresSettlementEntries` live, balanced, with `accounts_payable` leg | Pass — `market-system.ts:1180-1222` | source-verified |
| `futuresMarginAssetCents` counted once in `computeNav` | Pass — `market-system.ts:1471-1473`, `scoring.ts:819`, `:907`, `:966`, `:989` | source-verified |
| Night mark once per position, expiry before mark, no double settlement | Pass — `market-system.ts:553-555`, `#markFuturesToMarket:1963-1985`, `#settleExpiredFutures:1993-2098` | source-verified |
| `assertStateInvariants` reaches finance/ledger parity on Night close | Pass — `lat.md/simulation.md` + `finance.md`; `state/invariants.ts#assertStateInvariants` | source-verified |
| Cure deadline survives year boundary | **Fail (F1)** — `market-system.ts:1364-1367`, `:1379-1380`, `:1393` | source-verified |
| Deposit cure mark reconciles with readout/enforcement; correct enabling tool disclosed | **Fail (F2)** — `market-system.ts:1297-1306`, `observe-views.ts:1380-1422` | source-verified |
| Margin call cleared on recovery | **Fail (F3)** — `market-system.ts:1363` vs `:1310-1318` | source-verified |
| Runtime dispatch success for any of the above | **Not verified** — no probe executed | not re-probed |

## Source files inspected (key symbols)

- `src/farmbench/engine/market-system.ts`: `futuresSettlementEntries:1180`, `futuresMaintenanceFloorCents:1231`, `FUTURES_MARGIN_CURE_DAYS/FUTURES_MARGIN_ENABLING_TOOL:1243-1244`, `depositFuturesMargin:1248`, `enforceFuturesMaintenance:1341-1436`, `futuresMarginAssetCents:1471`, `futuresMarkOf:1843`, `futuresPositionMarks:1870`, `nightlyPositionMarks:1947`, `markFuturesToMarket:1963`, `settleExpiredFutures:1993`, Night call order in `createMarketSystem:548-558`.
- `src/farmbench/engine/markets.ts`: `FuturesPosition:104-125`, `FUTURES_INITIAL_MARGIN_RATE:129`, `FUTURES_MAINTENANCE_MARGIN_RATE:136`, `_MAINTENANCE_MARGIN_RATE:156`.
- `src/farmbench/engine/scoring.ts`: NAV fold `:819`, `:907-1003`.
- `src/farmbench/engine/observe-views.ts`: position book `:1368-1424` (floor/equity/call fields and `enablingTool:1422`).
- `src/farmbench/engine/observe-alerts.ts`: named deadlines incl. `futures:expiry` → `close_position` `:684-691`; no margin-call deadline entry.
- `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems:66-179` (no futures margin-call item).
- `src/farmbench/tools/registry/markets.ts`: `buy_futures:1141`, `close_position:1297`, `deposit_futures_margin:1384`.
- `src/farmbench/tools/registry/quotes.ts`: `get_futures_positions` style book `:680-718`.
- `src/farmbench/tools/input-schema-fallbacks.json`: `deposit_futures_margin` arg key entry.
- `src/farmbench/runner/dispatcher.ts#idempotencyKey:921-940`.
- `src/farmbench/engine/ledger.ts#postLedgerEntry` / `closePeriod` (durability; period close is agent-invoked, not automatic at year rollover).

## Historical cross-check (not current status)

The prior report in this folder claimed three Medium defects: year-boundary cure (its F-01), call survives recovery (its F-02) and wrong enabling tool (its F-03). Current source re-verification confirms all three themes are still present; the prompt's caveat labels map F1/F3/F2 respectively, with the additional stale-mark cure detail added to F2. Resolved items from the prompt's post-remediation notes are confirmed in source and listed under "Resolved since prior audit" in `findings-and-fixes.md`.

## Limits

- No 365-day run or dispatcher probe proves reachability, repeatability or economics at runtime; a source-only audit can establish defects and impossibility, not dispatcher success.
- The year-boundary and recovery defects were derived from source; the intra-day stale-mark divergence was derived by comparing `position.markCents` persistence timing against `futuresMarkPriceCents` recomputation.
- No claim is made about any seed's profitability; generic reference profitability does not prove this seam.
