# Stage 8 — Failure modes and recovery

**Stage verdict: Partially functional (source-verified).**
**Evidence class: `source-verified`.**

Each rejection path is traced through the handler and the dispatcher's result
code classifier. Most are specific, registered and non-destructive. One
rejection on the margin-call cure path returns an unregistered code and is
converted into a harness fault.

## Failure matrix

| Failure mode | Public action | Handler result | Dispatcher / recovery | Evidence |
|---|---|---|---|---|
| Insufficient cash for margin + fee | `buy_futures` | `INSUFFICIENT_FUNDS` → canonical `INSUFFICIENT_CASH`; `enablingTool: borrow_operating_line`; `requiredCents` | Specific rejection; state unchanged; agent can borrow or reduce qty | source-verified |
| Ineligible crop (non-bushel) | `buy_futures` / `get_futures_curve` | `NON_BUSHEL_LOT` with expected unit | Specific; no state change | source-verified |
| Invalid delivery day | `buy_futures` | `VALIDATION_ERROR` | No state change | source-verified |
| No market quote for crop | `buy_futures` | `INVALID_HEDGE` with `reason` | No state change | source-verified |
| Unknown position id | `close_position` / `deposit_futures_margin` / `roll_futures` | `UNKNOWN_POSITION` | Specific; no state change | source-verified |
| Invalid / over-cash cure deposit | `deposit_futures_margin` | `INVALID_DEPOSIT` (**unregistered**) | Dispatcher line `if (!isKnownToolCode(result.code))` turns it into `HARNESS_ERROR` with `harness: true`; provider session ends the day with `agent_failure` / `harness_error` | source-verified |
| Missed margin-call deadline | Night `enforceFuturesMaintenance` | No public rejection; forced liquidation | Posts `futuresSettlementEntries` once (`FUTURES-LIQUIDATION:<id>`), removes position, emits `MARGIN_LIQUIDATION` notice; uncovered loss to `accounts_payable`; no mint, no double-post | source-verified |
| Recovered position (no cure call) | Night `enforceFuturesMaintenance` | Skip branch | Deadline is not cleared (FUT-06), so a later dip after the old date liquidates immediately | source-verified |
| Call near year end | Night `enforceFuturesMaintenance` | Year-mismatch overdue | Liquidates at year day 1 instead of the full 3-day window (FUT-07) | source-verified |
| Covenant breach at day 306 | Night `checkLenderCovenants` | Waiver fee, cure-by day 313, default after | Non-futures-specific; open margin excluded from current assets (FUT-10) | source-verified |
| Caller-forged price (`priceCents`, `priceCentsPerBu`) | `buy_futures` / `close_position` | Engine quote used; `priceCents` echoed by shared policy; `priceCentsPerBu` declared and silently dropped | Engine quote is authoritative; no price can enter settlement (FUT-12 notes the echo gap) | source-verified |
| Duplicate settlement (same call replayed) | `close_position` / expiry / liquidation | Position already removed → `UNKNOWN_POSITION`; replay Night finds no expired position; onceKeys prevent double posting | Non-destructive; no second posting | source-verified |
| Blocked sale (pledged lot) | not applicable | Futures touch no lot; `lienSaleGuard` is only on lot outlets | N/A for this instrument | source-verified |
| Three identical failing calls | dispatcher | `LIMIT_REACHED` lock clears at next phase | Guard path fails safely | source-verified |

## Code classification check

| Code emitted on the futures path | Registered in `src/farmbench/tools/tool-codes.ts`? | Resulting status |
|---|---|---|
| `OK` | yes | ok |
| `INVALID_HEDGE` | yes | rejected |
| `NON_BUSHEL_LOT` | yes | rejected |
| `INSUFFICIENT_FUNDS` | yes (legacy alias → `INSUFFICIENT_CASH`) | rejected |
| `VALIDATION_ERROR` | yes | rejected |
| `UNKNOWN_POSITION` | yes | rejected |
| `INVALID_DEPOSIT` | **no** | **`HARNESS_ERROR` (harness true)** |

## End-to-end failure trace for FUT-04

| Layer | Exact symbol | Behavior |
|---|---|---|
| Public surface | `deposit_futures_margin` (`markets.ts#marketsToolEntries`, order 64.5) | Accepts `positionId`/`position`, `amountCents`/`amount` |
| Handler | `markets.ts#deposit_futures_margin` → `market-system.ts#depositFuturesMargin` | Rejects non-safe-integer, non-positive, or over-cash amounts with `{ ok: false, code: 'INVALID_DEPOSIT' }` |
| Dispatcher | `src/farmbench/runner/dispatcher.ts#invokeToolCore` | `if (!isKnownToolCode(result.code))` → `pushHarnessError(...)` and returns a `HARNESS_ERROR` envelope with `harness: true` |
| Session | `src/farmbench/providers/session.ts` | `if (session.harnessErrors.length > 0) return result('agent_failure', 'harness_error')` — the day ends as a harness failure |
| Recovery | none within the day | A normal agent mistake (typing a stale amount or depositing more than cash) kills the day and marks the attempt non-rankable |

## Stage findings

- **FUT-04 (High):** `INVALID_DEPOSIT` is unregistered; the cure path's own
  rejection becomes a harness fault. Fix: register `INVALID_DEPOSIT` in
  `TOOL_RESULT_CODES` (and map its status in `DOMAIN_REJECTION_CODES` if needed)
  or return the existing `INVALID_AMOUNT` code.
- **FUT-06 / FUT-07** are the nightly recovery edges described in stage 4.
