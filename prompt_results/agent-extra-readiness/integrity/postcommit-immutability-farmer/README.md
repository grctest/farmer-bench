# Post-commit immutability — audit index

Re-run against **current** `src/` and `lat.md` (HEAD `b22a8a34`, 2026-11-28). Lens: a committed ledger posting or event cannot be rewritten after commit.

**Verdict:** the core guarantee is **enforced, not advisory** on fresh v10 stores; gaps are legacy-row hash backfill and agent observability. No finding is falsified on a normal fresh-store path.

**Evidence labels used below:** `source-verified` = traced against current file/symbol with live-caller chain; `runtime-probed` = fixed-seed dispatcher probe (none run: `bun` is unavailable in this environment, only Node 26); `committed-artifact` = a repo test/manifest that source-specifies the contract.

| Stage | Doc | Summary |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | Observation surfaces postings/events but no integrity metadata |
| 2 Posting commit | [02-posting-commit.md](02-posting-commit.md) | `persistLedgerAndEvents` appends + rejects same-id rewrites |
| 3 Row parsing | [03-row-parsing.md](03-row-parsing.md) | `parseSnapshotRow`/`parseHashedRow` fail closed |
| 4 Event commit | [04-event-commit.md](04-event-commit.md) | Events share the posting append path |
| 5 Mutation probe | [05-mutation-probe.md](05-mutation-probe.md) | Write-side conflict guard throws; pre-watermark rows skipped |
| 6 Tamper evidence | [06-tamper-evidence.md](06-tamper-evidence.md) | Typed errors; null hashes / null state_hash bypass |
| 7 Replay read | [07-replay-read.md](07-replay-read.md) | Reload reproduces rows, verifies each digest |
| 8 Evidence & settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Fixed-seed loop works; no agent-visible proof |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | 4 findings, severity-ranked |

Key design docs: `lat.md/persistence-formats.md#Snapshot storage module`, `lat.md/provenance-integrity.md#Snapshot integrity`, `lat.md/persistence.md`, `lat.md/validity.md`, plus root `README.md`.
