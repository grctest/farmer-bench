# Closed-period ledger integrity farmer — agent-readiness audit

Lens: every posting keeps double-entry balance and a closed period cannot be mutated later. Persona: an AI agent running a fixed-seed season, letting the Night path post, then closing a period and trying to mutate it.

**Verdict: READY-WITH-GAPS.** Every posting is validated for double-entry balance before it is appended and the resulting ledger is re-checked; `closePeriod` posts one balanced close and sets a tick watermark that rejects postings at or before the close tick; the trial balance is published. The gap is semantic: the per-year `period_closed:<year>` marker and the tick watermark disagree about what "closed" means, so postings later in the same crop year reopen the year's income/expense after its close.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Balance sheet and trial balance expose accounts and period status. |
| 2 | Posting | [02-posting.md](02-posting.md) | Entries validated; debits must equal credits. |
| 3 | Balance check | [03-balance-check.md](03-balance-check.md) | Called by the writer, close, hub and scripted runner. |
| 4 | Trial balance | [04-trial-balance.md](04-trial-balance.md) | Live in close and balance-sheet reads. |
| 5 | Period close | [05-period-close.md](05-period-close.md) | Seals by tick, not permanently. |
| 6 | Unbalanced probe | [06-unbalanced-probe.md](06-unbalanced-probe.md) | Rejected before state mutation. |
| 7 | Post-close probe | [07-post-close-probe.md](07-post-close-probe.md) | Same/earlier tick rejected; later tick accepted. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Unit/property harness exists; no runtime probe here (Bun absent). |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact; **runtime-probed** = executed here (none: no Bun runtime is installed); **historical** = CHANGELOG/lat.md past change.
