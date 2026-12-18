# Stage 9 — Profit, invariants and repeatability

**Stage verdict: Not verifiable for economics; Partially functional for technical repeatability.** The source supports a complete 365-day loop and second-year persistence, but no authorized fixed-seed run was performed, so no entity profitability or terminal-state success is claimed. A position-id collision (FUT-04) is a technical repeatability gap.

Persona: seed `1`, standard ruleset/scenario, 365-day horizon (1,460 ticks). Claims are **source-verified**; committed scripts are **committed-artifact** leads only; runtime **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence class |
|---|---|---|
| Complete 365-day loop wired (open → mark → call/cure → settle → NAV) | Pass | source-verified |
| Cash, receivables/payables and NAV persist across tick/phase/year | Pass | source-verified |
| Invariants catch corrupt financial state | Pass except position-id uniqueness (FUT-04) | source-verified |
| Second-year repeatability of position/standing | Partial — FUT-04 | source-verified |
| Guard paths fail safely | Pass | source-verified |
| Fixed-seed 365-day run reaches terminal state without harness faults | Not verified | no probe authorized |
| Technical support vs economics reported separately | Pass (this document) | source-verified |

## Complete trace

| Element | Current source reality |
|---|---|
| Public tool / action / exact schema | Full futures tool set as in Stages 1–8; no per-year reset tool exists or is needed. |
| Registration / availability | Unchanged across years; `availableToolsForState` is phase/state based, not year based. |
| Handler / engine mutation / Night caller | `createMarketSystem` runs every tick (`systems.ts#createStandardSystems`); `runTick` advances the phase, runs all systems and calls `assertSummaryInvariants` + `assertStateInvariants` every tick (`tick.ts#runTick`, lines 98–119). `createFinanceSystem` runs the Night finance chain; `computeNav` reads the ledger-derived margin and payable balances. |
| Persisted state / invariants | `MarketState.positions` survives save/load; `finance.cashCents` is always recomputed from `accountBalanceCents(ledger,'cash')`; `scoring.ts#computeNav` includes `margin` at par (line 819/855) and `accounts_payable` in obligations (line 1559); `assertStateInvariants` checks ledger balance, duplicate ledger once-keys and id uniqueness across many collections but **not** market positions (FUT-04). |
| Observation / alert | `nightlyPositionMarks` publishes one row per futures and option position; `namedDeadlines` and `get_upcoming_obligations` surface expiry; notices record calls, liquidations and settlements. |
| Ledger / NAV | All futures postings are balanced by `postLedgerEntry`; P&L and margin release hit cash/marketing/other_income/accounts_payable; NAV carries the par margin asset and the payable liability exactly once. |
| Exact symbols | `tick.ts#runTick:83`, `systems.ts#createStandardSystems:196`, `market-system.ts#nightlyPositionMarks:1947`, `scoring.ts#computeNav:1032` / margin bucket `:819` / `#outstandingObligationsCents:1554`, `state/invariants.ts#assertUniqueIds:1357`, `ledger.ts#postLedgerEntry:150`. |

## Source-derived cash-flow reconciliation (not a runtime result)

For one position opened at notional `N = round(qty × entryQuote)`:
- Open: `margin = max(1, round(N × 0.08))`; fee `f = max(1, round(N × 1/10,000))` → cash decreases by `margin + f`; `margin` asset increases by `margin`.
- Each Night: `unrealized = round((mark - entry) × qty × direction)` persisted; no cash movement. A deferred quote accrues `(0.6/10,000) × daysToExpiry`; the mark equals spot at expiry.
- Close/expiry/liquidation at P&L `P`: cash returns `max(0, margin + P)`, `margin` asset falls by `margin`, `marketing` is debited for losses, `accounts_payable` credited for `max(0, -P - margin)`, `other_income` credited for gains; a second fee `f` is charged once with the `:close` once-key.
- NAV delta from the instrument is `P - 2f` (plus the payable liability when `P < -margin`), not a caller label. A same-instant round trip has `P = 0` and is therefore negative after fees; a deferred long must beat carry plus both fees. These are arithmetic identities from the cited code, **not** evidence that any seed is profitable.

## Technical support vs economics

- **Technical support — Partially functional.** The loop is fully wired and its postings balance; the open defects are identity/alias/observability, not a missing cash-flow stage. No harness crash or money mint was found in source.
- **Economics — Not verifiable.** Neither generic reference profitability nor the one committed scenario establishes profitability for this instrument. `src/farmbench/runner/scripted.ts#futures_options_settlement` (lines 744–761) is a checked-in open→close script and `CHANGELOG.md` records a margin-call banner, but both are dated committed artifacts; no `bun test`, dispatcher probe or fixed-seed 365-day run was executed. Entity-level profitability, a two-year standing path and the terminal-state claim remain unprobed.

## Repeatability gap

The close/expiry/liquidation paths delete the position, so a genuinely second cycle works in principle, but the count-based id allocator (FUT-04) can reuse a suffix after a deletion, leaving a live position that no id-based action can reach. There is no futures position uniqueness invariant to catch it. See [findings-and-fixes.md](findings-and-fixes.md).
