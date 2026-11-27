# Stage 5 — Period close

**Design claim.** `lat.md/finance.md#Ledger`: `closePeriod` plus `trialBalanceCents` verify a closed period; closing freezes further postings.

**Source-verified implementation.** `src/farmbench/engine/ledger.ts#closePeriod` (`:348-395`): closes income/expense balances into `retained_earnings` with a single balanced posting via `postLedgerEntry` (`:390-394`), and returns `{...ledger, closed: true, closedAtTick: clock.ticks}`. If there are no income/expense balances it still sets `closed/closedAtTick` (`:374-376`). `LedgerState.closed?: boolean` and `closedAtTick?: number` are declared at `:51-54`.

**Live caller (not test-only).** `src/farmbench/tools/registry/finance-tax.ts#close_period` (`:305-361`), phase `M/A/E`, calls `closePeriod(state.ledger, state.clock, 'Period close ${yearIndex}')` (`:326-330`) and stamps an idempotency marker `period_closed:${yearIndex}` in `programsState.applications` (`:317-325`, check at `:319`). It emits a `PERIOD_CLOSED` notice and returns `{yearIndex, closedAtTick, trialBalance, balanceSheet}`.

**What works.** The close is real state mutation (not a notice), idempotent at the tool layer, and the guard it sets is consulted by `postLedgerEntry` (Stage 7). The prompt's suspicion that "`closePeriod` seals nothing" is false in current source.

**What is broken/missing (functional trap).** The tool is callable in `M/A/E` of any day. Once `ledger.closed === true`, every subsequent `postLedgerEntry` throws — including all Night finance passes (`finance-system.ts` → lifecycle/insurance/payroll/tax/obligations/transfers/lending wrappers, which call `postLedgerEntry` directly and have no closed-ledger bypass). A mid-year `close_period` therefore breaks the next Night settlement rather than merely freezing a historical period. The ledger has a single global `closed` flag with no per-period key, so "crop-year close" cannot be distinguished from "permanent freeze".

**Fix.** Replace `closed?: boolean` with `closedThroughTick?: number` (or a set of closed period keys) and let `postLedgerEntry` reject only postings with `clock.ticks <= closedThroughTick`; alternatively restrict `close_period` to day 365 and have Night settlement bypass only its own auto-close posting.

**Evidence class:** source-verified. No runtime probe run (so the Night-failure consequence is a traced code-path inference, not an observed run failure).
