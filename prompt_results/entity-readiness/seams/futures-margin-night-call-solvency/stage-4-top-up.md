# Stage 4: Top-up

Verdict: **Partial** · Evidence class: **source-verified**

The deposit itself posts one balanced cash transfer and raises recorded margin once (idempotent at the dispatcher boundary), but the cure clock and disclosure are defective: the deadline collapses at the year boundary (F1), the cure decision uses a stale mark while the readout uses a fresh one and names the wrong enabling tool (F2), and a call is never cleared by a market recovery (F3).

## Complete seam trace

| Item | Current reality | Exact source symbol | Evidence class |
|---|---|---|---|
| Public tool | `deposit_futures_margin` (order 64.5, phase `*`), provider-visible, complete args `positionId`/`position`, `amountCents`/`amount` | `markets.ts:1381-1414`; `input-schema-fallbacks.json` key entry | source-verified |
| Handler | Validates position id, safe positive integer amount, cash cover; posts one `margin` debit / `cash` credit; increments `marginCents`; clears the call stamp only if cured | `market-system.ts#depositFuturesMargin:1248-1338` | source-verified |
| Mutation | `finance.cashCents` refreshed from ledger; position `marginCents += amountCents`; stamp removed when `cured` | `market-system.ts:1321-1336` | source-verified |
| Night caller | `enforceFuturesMaintenance` issues the call (with `FUTURES_MARGIN_ENABLING_TOOL`) and liquidates when overdue | `market-system.ts#enforceFuturesMaintenance:1341-1436`, call at `:1368-1400`, liquidation at `:1401-1433` | source-verified |
| Observation | `marginCallRisk`, `marginCallAmountCents`, `marginCallDeadlineDay`, `marginCallYearIndex` in the position book; `MARGIN_CALL` notice carries `enablingTool: deposit_futures_margin`; readout row hard-codes `enablingTool: buy_futures` | `observe-views.ts:1412-1422`; `market-system.ts:1385-1396` | source-verified |
| Ledger effect | Deposit: `margin` debit / `cash` credit (one posting). Liquidation: `futuresSettlementEntries` balanced posting with `accounts_payable` leg | `market-system.ts:1277-1293`, `:1402-1415` | source-verified |
| Idempotency | Duplicate deposit with the same `callId`/args/day/phase replays the cached result via dispatcher idempotency key `content:<callId>:<digest>`; without a callId the key is per-round (`native:<round>:<digest>`) | `runner/dispatcher.ts#idempotencyKey:921-940` | source-verified |

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | Registered, visible, complete schema (`markets.ts:1384-1389`) |
| Reachable | Pass | Phase `*` and cash-funded; agent can respond in `M/A/E` and sees the call notice at the next morning (`market-system.ts:1244`, notice `:1394`) |
| Executed | Pass (deposit) | One balanced posting and one margin increment (`market-system.ts:1277-1293`, `:1317`) |
| Effective | Pass | Amount is a state-cover-checked integer; cure uses state-derived floor/equity, never a caller price (`market-system.ts:1270-1276`, `:1297-1306`) |
| Observable | Partial | Call level/deadline/notice disclosed, but the position row names `buy_futures`; the displayed call amount is computed from a fresh mark while the cure check uses a stale one — F2 |
| Settled | Pass | Deposit and liquidation postings are balanced and durable (`market-system.ts:1277`, `:1403`) |
| Repeatable | Partial | Three-day window is correct except at year boundary (F1); clock never restarts after a recovery (F3) |

## Trace and notes

- A deposit posts exactly one `margin` debit / `cash` credit and raises `marginCents` once. Replaying an identical call is suppressed by the dispatcher's content-addressed idempotency key (`dispatcher.ts:921-940`), so a duplicate deposit posts nothing under a stable `callId`; the engine handler itself has no once-key, so distinct callIds in the same round post distinct deposits (agent-chosen top-ups, not a mint).
- F1: `marginCallDeadlineDay = clock.day + 3` with `marginCallYearIndex`, and the overdue test treats any year change as overdue (`market-system.ts:1364-1367`, `:1379-1380`), collapsing the cure window near day 365.
- F2: `depositFuturesMargin` computes `mark` from `position.markCents` (`:1297-1299`) while `observe-views.ts:1380-1398` and Night enforcement use a fresh `futuresMarkPriceCents` mark; `observe-views.ts:1422` names `buy_futures` on a live call.
- F3: `if (equity >= floor) continue;` (`:1363`) leaves the stamp intact; only a deposit clears it (`:1310-1318`).

Findings: **F1, F2, F3** in [findings-and-fixes.md](findings-and-fixes.md).
