# Stage 5 - Night reconciliation

Trace the batched finance settlement and confirm cash equals the ledger sum at day close.

## What works

- Night finance is a fixed ordered chain composed by `createFinanceSystem` (`src/farmbench/engine/finance-system.ts`, described in `lat.md/finance.md#Night settlement` and `lat.md/finance-night.md#Night finance internals`). Every wrapper is a no-op unless its seam exists, and every pass that posts cash reads the ledger back or delegates to a helper that does (`payOrAccrue`, `postLedgerEntry` + `accountBalanceCents`).
- The Night-close tick runs the full hub after all systems (`facade.ts:333-339`, `tick.ts:116-118`), so the batched settlement is reconciled at day close by construction.
- `assertLedgerBalanced` also runs inside every `postLedgerEntry` (`ledger.ts:255`), so each Night posting is individually balanced even before the hub.

## What is missing / residual risk

- `L-03`: morning/afternoon/evening tick systems that post cash (e.g. the evening deferred-pay settlement, `marketing-contracts.ts:840`) are not hub-checked until Night close. A desync introduced there persists for up to three phases. The dispatcher still checks every agent tool call in between.
- `assertSummaryInvariants` - the cheap cash-parity check - exists (`invariants.ts:214-244`) but runs only when `FARMBENCH_VALIDATE_SUMMARY=1` (`tick.ts:17-18,109-115`).

## Exact fix

Call `assertSummaryInvariants` unconditionally on every tick (`tick.ts:109`), keeping the full hub at Night close and `validateAlways`.

## Verdict

Functional at day close; intermediate phases rely on the per-tool hub.
