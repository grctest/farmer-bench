# Prompt: The post-commit immutability farmer

Audit of FarmBench under one narrow systems lens: **a committed ledger posting or event cannot be rewritten after commit** — is that guarantee exposed, reachable, enforced, observable, and tamper-evident through the public tool surface?

Audited on 2026-12-29 against the current `src/` and `lat.md/` tree.

## Verdict

**Enforced end-to-end and observable through the agent surface.** Committed snapshot, ledger and event rows are immutable and tamper-evident at the storage boundary and the agent can verify them: a fixed-seed (`--seed 1`) dispatcher probe confirmed that committed rows are tamper-evident on read (`STATE_HASH_MISMATCH`, `ROW_HASH_MISMATCH`), that re-committing a colliding posting id with different content is rejected (`ledger posting POST-000001 changed after commit`), that an in-place edit below the append watermark is now rejected (`ROW_HASH_MISMATCH`), that a snapshot that disagrees with the normalized rows fails reconciliation, and that a fresh read handle reproduces committed rows and hashes exactly.

All originally flagged gaps are closed:

- **Agent-visible integrity** — the read-only `get_commit_integrity` tool returns paginated per-row `verified` summaries for persisted postings/events, the raw and canonical state hashes, append watermarks and the append-only correction policy; `get_financial_report` accepts `includePostings` + `cursor`/`limit` to page committed postings.
- **Watermark blind spot** — `persistLedgerAndEvents` re-verifies the committed prefix when the array is at/above the watermark, throwing `ROW_HASH_MISMATCH` for an in-place ledger or event edit.
- **`verify-run` depth** — `runVerifyRun` now recomputes ledger/event row hashes and snapshot states and reports the typed `PersistedDataError` code.
- **Runtime reconciliation** — snapshot reads (`readSnapshotStates`, `readSnapshotImpl`, `readOpeningStateImpl`) reconcile each frame against the normalized rows, not only during the v10 migration.
- **Append-only by contract** — there is no public rewrite path; corrections must append a reversing posting, documented in `lat.md`.

Audit evidence below records the pre-fix state on 2026-12-29; the Implementation status table in [findings-and-fixes.md](findings-and-fixes.md) records each fix, the changed symbols, and the regression tests/probes that verify it.

### Original audit verdict (2026-12-29)

**Verified at the storage boundary; partially wired to the agent surface.** A fixed-seed (`--seed 1`) dispatcher probe confirmed that committed snapshot, ledger and event rows are tamper-evident on read (`STATE_HASH_MISMATCH`, `ROW_HASH_MISMATCH`), that re-committing a colliding posting id with different content is rejected (`ledger posting POST-000001 changed after commit`), and that a fresh read handle reproduces committed rows and hashes exactly. At audit time the public tool surface had no rewrite path and no integrity readout, `persistLedgerAndEvents` had a watermark blind spot, and `farmbench verify-run` did not recompute ledger/event row hashes; these are now fixed.

Year-scale evidence is limited to the committed seed-1 reference hash (`realism/bench/bench.json`, 1,460 ticks) plus source verification; a full live 365-day dispatcher year was not executed (see `verification.md`).

## Stage reports

| Stage | Document | Evidence | Result |
|---|---|---|---|
| 1 | [01-orientation.md](01-orientation.md) | runtime-probed + source-verified | Read tools work and carry `stateHash`; persisted row hashes are not agent-visible |
| 2 | [02-posting-commit.md](02-posting-commit.md) | runtime-probed + source-verified | Append-only inserts; live caller chain traced; appends fixed at commit |
| 3 | [03-row-parsing.md](03-row-parsing.md) | source-verified + runtime-probed | Recomputes hashes on read and throws typed errors |
| 4 | [04-event-commit.md](04-event-commit.md) | runtime-probed + source-verified | Events share the same append-only watermarked path and row hashes |
| 5 | [05-mutation-probe.md](05-mutation-probe.md) | runtime-probed | No public rewrite path; append-id collision rejected; watermark edit accepted |
| 6 | [06-tamper-evidence.md](06-tamper-evidence.md) | runtime-probed | SQL tamper blocked with `ROW_HASH_MISMATCH` / `STATE_HASH_MISMATCH` |
| 7 | [07-replay-read.md](07-replay-read.md) | runtime-probed + source-verified | Read-only reopen reproduces rows and state hashes exactly |
| 8 | [08-evidence-settlement.md](08-evidence-settlement.md) | runtime-probed + source-verified | Immutability holds on a fixed-seed probe; 365-day year not run |

## Findings and verification

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol-level fixes
- [verification.md](verification.md) — evidence classes, live-caller chains, and probe limits

## Probe

- [probes/probe-postcommit.seed1.ts](probes/probe-postcommit.seed1.ts) — original fixed-seed dispatcher probe (`bun .../probes/probe-postcommit.seed1.ts`); re-run after the fixes it reports `watermarkedEditResult: "rejected: ROW_HASH_MISMATCH"`.
- [probes/probe-postcommit-fixed.seed1.ts](probes/probe-postcommit-fixed.seed1.ts) — post-fix fixed-seed probe covering `get_commit_integrity`, watermark rejection and snapshot/ledger reconciliation.

## Method

- Evidence classes: `runtime-probed` (fixed-seed dispatcher probe, seed 1) and `source-verified` (symbol/caller trace against current `src/` and `lat.md/`).
- Every claim cites either a file/symbol pair with its live-caller chain or the seed-1 probe result.
- Scope kept to post-commit immutability of ledger postings and events; home life and post-death succession were not audited.
