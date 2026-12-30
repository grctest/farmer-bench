# Stage 4 — Margin top-up

Scope: a margin deposit posts one cash transfer and raises the recorded margin
once; a duplicate deposit posts nothing.

## Result — Partially functional (`source-verified`)

## End-to-end trace

| Element | Evidence |
|---|---|
| Public tool | `deposit_futures_margin` (`src/farmbench/tools/registry/markets.ts:1846-1875`), phase `*`, schema keys `positionId`/`amountCents` (plus aliases `position`, `amount`) |
| Handler | `deposit_futures_margin.invoke` → `depositFuturesMargin` (`src/farmbench/engine/market-system.ts:1325-1396`) |
| Mutation | validates `amountCents` is a positive safe integer ≤ `state.finance.cashCents`; posts `margin` debit / `cash` credit; recomputes `equityAfter` and `floorAfter`; clears `marginCallDeadlineDay`/`marginCallYearIndex` only when `equityAfter >= floorAfter`; raises `marginCents` |
| Night caller | none required; the cure is a tool call. The next Night's `enforceFuturesMaintenance` re-checks equity/floor |
| Observation | return `data: { positionId, amountCents, marginCents }`; `get_futures_positions` and the observation slice publish the updated margin/floor |
| Ledger effect | one balanced posting: `margin` debit, `cash` credit, with `finance.cashCents = accountBalanceCents(ledger, 'cash')` |
| Symbols | `depositFuturesMargin`, `FUTURES_MARGIN_ENABLING_TOOL`, `FUTURES_MARGIN_CURE_DAYS` |
| Evidence class | `source-verified` |

## Gate check

| Gate | Result |
|---|---|
| Exposed | Pass — provider-visible tool with complete argument keys |
| Reachable | Pass — callable in every phase (`phase: '*'`) whenever a position exists |
| Executed | Pass — validates, posts one balanced transfer, updates margin |
| Effective | Pass — cure decision is derived from state equity and the standing-aware floor, never a caller amount |
| Observable and recoverable | **Fail** — `FMN-02`: an over-cash / non-positive deposit returns the unregistered code `INVALID_DEPOSIT`, which the dispatcher rewrites to `HARNESS_ERROR` (`harness: true`) and the provider session classifies as `agent_failure`/`harness_error` |
| Settled and durable | Pass — ledger balance and position margin persist; the call clears only on real cover |
| Repeatable | **Fail** — `FMN-05`: no once key or idempotency argument, so a repeated identical deposit posts a second transfer and raises margin twice |

## Defects observed

- **FMN-02 (High):** `INVALID_DEPOSIT` is absent from
  `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES`,
  `src/farmbench/runner/dispatcher.ts:1615` converts any unregistered code into
  `HARNESS_ERROR`, and `providers/session.ts:1279` downgrades the day to
  `agent_failure`/`harness_error`.
- **FMN-05 (Medium):** `depositFuturesMargin` posts without a `onceKey`, so a
  retried call is not idempotent.
- **FMN-14 (Low):** no unit test exercises `deposit_futures_margin` (only the
  registry inventory list names it).
