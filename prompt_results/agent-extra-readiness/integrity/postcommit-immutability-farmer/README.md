# Post-commit immutability farmer — agent-readiness audit

Lens: a committed ledger posting or event cannot be rewritten after commit. Persona: an AI agent committing postings/events over a fixed-seed season and attempting to alter a committed row through public paths.

## Verdict: READY

Ledger and event rows are insert-only with `ON CONFLICT DO NOTHING` plus a payload/hash-equality guard that throws on any post-commit change, each row carries a SHA-256 digest verified on read (a mismatch raises `ROW_HASH_MISMATCH` and blocks the read), no UPDATE/DELETE path targets those tables, and truncation deliberately retains them. Residual gaps are error typing/observability and the absence of a committed tamper probe (no Bun runtime here).

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Evidence reads expose rows with verified hashes. |
| 2 | Posting commit | [02-posting-commit.md](02-posting-commit.md) | Insert-only with equality guard and watermarks. |
| 3 | Row parsing | [03-row-parsing.md](03-row-parsing.md) | Stored digest is recomputed; mismatch throws. |
| 4 | Event commit | [04-event-commit.md](04-event-commit.md) | Same immutable append path for events. |
| 5 | Mutation probe | [05-mutation-probe.md](05-mutation-probe.md) | No public path rewrites a committed row; divergent replay throws. |
| 6 | Tamper evidence | [06-tamper-evidence.md](06-tamper-evidence.md) | Integrity failure blocks the read, not just logs. |
| 7 | Replay read | [07-replay-read.md](07-replay-read.md) | Snapshot state and normalized rows reload identically. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | No committed tamper probe; Bun runtime absent. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact; **runtime-probed** = executed here (none: no Bun runtime is installed); **historical** = CHANGELOG/lat.md past change.
