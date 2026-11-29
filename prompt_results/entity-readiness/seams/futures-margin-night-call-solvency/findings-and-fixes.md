# Findings and fixes — futures margin → night call → solvency (current source)

**source-verified** unless labeled. Seed 7, `standard`, one open futures position with posted margin, 365-day horizon; no runtime success claimed.

## FMN-01 — No provider-visible margin top-up path [High]

- **Evidence**: futures tools are `buy_futures` (`tools/registry/markets.ts:869`), `roll_futures` (`tools/registry/advanced-systems.ts:1151`), `get_futures_curve` and `get_futures_positions` (`quotes.ts:150,615`). A registry-wide search finds no margin-deposit/top-up action. When equity falls below the floor, `engine/market-system.ts#enforceFuturesMaintenance:980-1037` immediately posts `futuresSettlementEntries`, deletes the position and emits `MARGIN_LIQUIDATION`.
- **Impact**: the advertised "margin call" has no recovery branch. An agent cannot add cash to margin, cannot see a call deadline, and loses the position on the first breach — the "Observable and recoverable" and "Repeatable and economical" gates fail.
- **Exact fix**: add a `deposit_futures_margin` tool in `src/farmbench/tools/registry/markets.ts` that resolves the position from state, validates cash, posts one balanced `cash`/`margin` ledger entry, increments `position.marginCents`, and refuses a duplicate deposit for the same `positionId`/day with `ALREADY_DEPOSITED`; expose a `marginCallDeadlineDay` and `enablingTool: 'deposit_futures_margin'` from `get_futures_positions`/observation, and defer liquidation until the deadline passes.
- **Positive regression**: a below-floor position can be topped up before the deadline, stays open, and margin NAV rises exactly once.
- **Negative regression**: a duplicate deposit or a deposit on a closed/unknown position posts no cash and returns `ALREADY_DEPOSITED`/`UNKNOWN_POSITION`.

## FMN-02 — Unmet call does not reach credit/rating [Medium]

- **Evidence**: `futuresSettlementEntries:944-951` credits `accounts_payable` for a loss beyond posted margin, but no caller invokes `applyCreditRatingEvent` or `borrowOperatingLine` for that shortfall. `computeNav` counts the payable as a liability; `creditRatingFromApplications` is untouched.
- **Impact**: the seam's "reach cash, credit and NAV exactly once" promise holds only for cash and NAV. A large futures loss does not degrade borrowing capacity the way a loan default does, so solvency can look better than the loss warrants.
- **Exact fix**: in `enforceFuturesMaintenance`/`settleExpiredFutures`, when `unpaid > 0`, call `recordLoanDefaultConsequences`-style rating logic (or a new `recordFuturesLossConsequences(state, unpaid)`) so a futures default is remembered by `creditRatingFromApplications`; add a matching invariant.
- **Positive regression**: an uncovered futures loss lowers the rating band and the next `request_credit` sees the downgrade.
- **Negative regression**: a fully covered margin release leaves the rating unchanged.

## FMN-03 — Margin NAV bucket doc drift [Low — resolved in source]

- **Evidence**: `futuresMarginAssetCents` comment at `market-system.ts:1069-1072` says the scoring bucket lives outside the module, but `engine/scoring.ts:42,591` imports and uses it in NAV totals.
- **Impact**: none in behavior; the comment could mislead a future auditor into treating the bucket as unwired.
- **Exact fix**: documentation-only — update the comment in `src/farmbench/engine/market-system.ts#futuresMarginAssetCents` to state that `computeNav` consumes it directly.
- **Positive regression**: NAV includes the ledger `margin` balance once.
- **Negative regression**: removing the helper breaks the NAV build (proving the live dependency).

## Now-fixed / resolved

- Night mark runs once per position with a deterministic state-derived price (`markFuturesToMarket`, Night sequence `:326-331`).
- `futuresMaintenanceFloorCents` is standing-aware and live in the breach check.
- `futuresSettlementEntries` produces balanced entries with an `accounts_payable` leg for uncovered losses.
- Expiry removes settled positions (`settleExpiredFutures:1530-1539`), so close and expiry cannot double-pay.
- `computeNav` counts the margin asset once via `futuresMarginAssetCents`.

## Non-findings / verified-correct boundaries

Caller-supplied prices cannot enter marks; ornamental futures are rejected at expiry; option margin calls are a separate, live path outside this seam. Runtime call behavior and economics are **not verifiable** here.
