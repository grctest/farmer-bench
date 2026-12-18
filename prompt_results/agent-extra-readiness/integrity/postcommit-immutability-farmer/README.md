# Post-commit immutability farmer — agent-readiness audit

**Lens:** a committed ledger posting or event cannot be rewritten after commit.  
**Persona:** an AI agent playing a fixed-seed 365-day season through the public tool surface,
committing postings and events, then trying to alter an already-committed row and checking whether
the stored record or its digest changes. The persona does not hand-edit snapshot files.  
**Repo:** `/workspace/farmer-bench`  
**Run constraint:** static audit only (no tests, no season simulations, read-only codebase), per
the runner brief.

## Verdict: CONDITIONALLY READY

For the **agent tool surface**, committed rows are immutable: no registered tool can address an
existing posting or event for mutation, the store writes with insert-only conflict handling, and
readers verify per-row digests. The **documented guarantee is only partially enforced**, because
the write-time guard is scoped to the suffix above the watermark, a NULL `state_hash` is trusted,
and metadata columns sit outside every digest. `replay --resume --until-day`, the one public
cross-check between a replayed segment and committed snapshots, always reports a mismatch.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Current-day postings/events are visible, but without integrity metadata and with several read arguments unreachable. |
| 2 | Posting commit | [02-posting-commit.md](02-posting-commit.md) | Insert-only with conflict guard and watermarks; the guard covers only the appended suffix. |
| 3 | Row parsing | [03-row-parsing.md](03-row-parsing.md) | Stale digests are rejected; a NULL digest is trusted and metadata columns are unchecked. |
| 4 | Event commit | [04-event-commit.md](04-event-commit.md) | Events share the immutable append path and verified reads; same suffix/metadata gaps. |
| 5 | Mutation probe | [05-mutation-probe.md](05-mutation-probe.md) | No agent path rewrites a committed row; the store-level rollback API is public, dead and unvalidated. |
| 6 | Tamper evidence | [06-tamper-evidence.md](06-tamper-evidence.md) | Integrity failures block reads, but null-hash and metadata edits bypass them; seals are rewritable. |
| 7 | Replay read | [07-replay-read.md](07-replay-read.md) | Frames re-verify on read; `--resume --until-day` can never report equality. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | The 365-day season path is append-only by trace; no season-level tamper probe exists. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked list (Critical 0,
High 2, Medium 6, Low 6) with exact file/symbol fixes.

## Key findings

- **F1 (High):** `parseSnapshotRow` accepts a NULL `state_hash`, so a tampered snapshot passes if
  invariants hold (`snapshot-storage.ts:338–360`).
- **F2 (High):** `replay --resume --until-day` resumes from the newest snapshot and compares a
  domain-prefixed hash with a plain SHA-256, so `equal` is always false (`replay.ts:189–299`).
- **F3 (Medium):** the post-commit guard only inspects the suffix above the per-run watermark; no
  read path reconciles normalized ledger/event rows with snapshot state.
- **F4 (Medium):** `state_snapshot.tick/year_index/day/phase`, `ledger.tick`, `events.start_tick`
  and the row id columns are outside every digest.
- **F5 (Medium):** the agent has no readout of committed-row integrity; observation shows an
  unverified current-day state slice.
- **F6 (Medium):** handler-read read-tool arguments (`get_observation.mode`,
  `includeProvenanceGapReport`, `get_cash_flow_statement.monthly/category`,
  `get_nav_breakdown.section`) are missing from the generated schemas and rejected.
- **F7 (Medium):** grid records bind to the newest snapshot, and the human-session finalize writes a
  grid-less terminal snapshot, hiding committed rasters from replay/resume.
- Medium/low remainder: rewritable run seals (F10), untyped integrity errors (F8), dead rollback
  seam (F9), public `truncateRunAfter` (F11), unhashed day logs/transcript/score (F12), uncalled
  strict parser (F13), missing season-level tamper probe (F14).

## What holds

- `postLedgerEntry` appends and never rewrites (`engine/ledger.ts:215–265`).
- `persistLedgerAndEvents` uses `ON CONFLICT DO NOTHING` plus a payload/hash equality guard inside
  the phase transaction (`persistence/snapshot-storage.ts:142–230`;
  `persistence/run-store.ts:1275–1307`).
- No UPDATE/DELETE targets the `ledger` or `events` tables in live code; rollback retains them and
  resets watermarks (`run-store.ts:1173–1220`).
- Per-row digests are verified on read and a mismatch throws `ROW_HASH_MISMATCH`
  (`snapshot-storage.ts:238–294`; `run-store.ts:910–942`).
- `run_opening` is written once, never pruned, and verified on read (`run-store.ts:944–971`).
- Archives are rebuilt and re-hashed before verification, and bundles are verified before import
  (`persistence/archive.ts:139–378`).

## Evidence labels

- **source-verified** — read in this checkout (all findings here).
- **committed-artifact** — a committed doc or artifact (`lat.md/`, `docs/reference/`).
- **runtime-probed** — executed in this audit: **none** (operator brief restricts to static
  evidence; Bun 1.4.5 is present in the environment but no probe or test was run).
- **historical** — past change recorded in `CHANGELOG.md`/`lat.md`.

## Reading scope

Only the non-test `lat.md/*.md` documents, the root `README.md`, and the source files cited in each
document were read, per section 1 of the prompt and the runner brief.
