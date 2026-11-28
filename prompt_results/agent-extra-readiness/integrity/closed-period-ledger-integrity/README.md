# Closed-period ledger integrity — audit index

Re-run against **current** `src/` and `lat.md` (HEAD `b22a8a34`, 2026-11-28). Lens: every posting keeps double-entry balance and a closed period cannot be mutated later.

**Verdict:** double-entry balance is enforced on every live posting path; a closed-period guard **does** exist (`ledger.ts:147-151`), so the prompt's "no guard" suspicion is false. The real High finding is that `close_period` is reachable mid-year and globally traps all later settlement.

**Evidence labels:** `source-verified` = current file/symbol + live-caller chain; `runtime-probed` = fixed-seed probe (none run — `bun` unavailable, Node 26 only); `committed-artifact` = repo test/source-spec.

| Stage | Doc | Summary |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | Accounts/trial balance/closed marker not in observation |
| 2 Posting | [02-posting.md](02-posting.md) | Balance validated before mutation |
| 3 Balance check | [03-balance-check.md](03-balance-check.md) | `assertLedgerBalanced` live on invariants/read |
| 4 Trial balance | [04-trial-balance.md](04-trial-balance.md) | Consumed by registered tools |
| 5 Period close | [05-period-close.md](05-period-close.md) | `closePeriod` seals globally; mid-year reachable |
| 6 Unbalanced probe | [06-unbalanced-probe.md](06-unbalanced-probe.md) | Rejected before mutation |
| 7 Post-close probe | [07-post-close-probe.md](07-post-close-probe.md) | Blocked, but untested; traps settlement |
| 8 Evidence & settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Balance holds; close trap is High |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | 4 findings, severity-ranked |

Key docs: `lat.md/finance.md#Ledger`, `lat.md/invariants.md#Invariant hub`, `lat.md/finance-night.md#Transfers and compliance`, plus root `README.md`.
