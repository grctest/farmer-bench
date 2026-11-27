# Closed-period ledger integrity farmer — audit index

**Lens:** every posting keeps double-entry balance and a closed period cannot be mutated later.
**Persona:** an AI agent running a fixed-seed (`--seed 1`) season, letting Night settlement post and close periods, then using the cited ledger test harnesses to inject an unbalanced posting and a post-close mutation.
**Evidence policy:** all claims **source-verified** from current `src/` and cited test source. No runtime probe executed (`bun` unavailable); no `--seed 1` dispatcher run or `bun test` invocation is claimed.

## Documents (one per stage)

| Stage | File | Verdict |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Partial — trial balance visible, closed status not |
| 2. Posting | [02-posting.md](02-posting.md) | Works — balance checked before mutation |
| 3. Balance check | [03-balance-check.md](03-balance-check.md) | Works — live invariant + test coverage |
| 4. Trial balance | [04-trial-balance.md](04-trial-balance.md) | Works — agent-visible via tools |
| 5. Period close | [05-period-close.md](05-period-close.md) | Works but risky: closes all later postings |
| 6. Unbalanced probe | [06-unbalanced-probe.md](06-unbalanced-probe.md) | Rejected |
| 7. Post-close probe | [07-post-close-probe.md](07-post-close-probe.md) | Rejected — real guard |
| 8. Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Enforcement live; observability and close-timing gaps |

**Ranked findings:** [findings-and-fixes.md](findings-and-fixes.md).

## Design docs consulted (non-test `lat.md` only)

`lat.md/finance.md#Ledger` and `#Obligations, tax, and bankruptcy`, `lat.md/invariants.md#Invariant hub`, `lat.md/finance-night.md#Transfers and compliance`, plus root `README.md` and the remaining non-test design docs. `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**` not read.

## Headline conclusion

The prompt's suspected seam ("`ledger.ts` has no closed-period guard, so `closePeriod` seals nothing") is **false** in current source: `postLedgerEntry` checks `ledger.closed` at `ledger.ts:147-151` and throws, `closePeriod` sets `closed/closedAtTick` (`:375,390-394`), and a live `close_period` tool calls it (`tools/registry/finance-tax.ts:308-330`). Double-entry balance is enforced both per-posting and via the invariant hub. The real defects are observability (no closed-period status in `get_credit_status`/`get_lender_status` or observation) and a functional trap: the tool can close the ledger mid-year, after which Night settlement's postings throw with no bypass.
