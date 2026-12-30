# Prompt: The post-commit immutability farmer

Audit of FarmBench under one narrow systems lens: **a committed ledger posting or event cannot be rewritten after commit** — is that guarantee exposed, reachable, enforced, observable, and tamper-evident through the public tool surface?

Audited on 2026-12-29 against the current `src/` and `lat.md/` tree.

## Verdict

**Verified at the storage boundary; partially wired to the agent surface.** A fixed-seed (`--seed 1`) dispatcher probe confirmed that committed snapshot, ledger and event rows are tamper-evident on read (`STATE_HASH_MISMATCH`, `ROW_HASH_MISMATCH`), that re-committing a colliding posting id with different content is rejected (`ledger posting POST-000001 changed after commit`), and that a fresh read handle reproduces committed rows and hashes exactly. However:

- The **public tool surface has no rewrite path and no integrity readout** — an agent cannot attempt a post-commit rewrite, cannot ask whether a row is verified, and cannot inspect historical postings (only the current-day `activity.postings` in `get_observation`).
- `persistLedgerAndEvents` has a **watermark blind spot**: an in-place edit to a posting/event already below the append watermark is silently accepted into the next snapshot (runtime-probed), with no reconciliation against the normalized `ledger`/`events` rows.
- `farmbench verify-run` does not recompute ledger/event row hashes.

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

- [probes/probe-postcommit.seed1.ts](probes/probe-postcommit.seed1.ts) — fixed-seed dispatcher probe (`bun .../probes/probe-postcommit.seed1.ts`)

## Method

- Evidence classes: `runtime-probed` (fixed-seed dispatcher probe, seed 1) and `source-verified` (symbol/caller trace against current `src/` and `lat.md/`).
- Every claim cites either a file/symbol pair with its live-caller chain or the seed-1 probe result.
- Scope kept to post-commit immutability of ledger postings and events; home life and post-death succession were not audited.
