# Post-commit immutability farmer — readiness audit index

Scope: one narrow systems lens — **can a committed ledger posting or event be rewritten after commit, and is that rewrite observable and tamper-evident?** The audit reads the design docs, adopts a fixed-`--seed 1` tool-calling persona, traces every stage of the commit/replay loop, and runs direct store probes that alter committed rows. It does not audit broad profitability, enterprise tech trees, owner home life, or succession. No live model provider was invoked.

## Probe setup

All results below were produced by running the repository through its public tool and store surface with Bun 1.4.4 (`export PATH="/workspace/.tools:$PATH"`), using `FARMBENCH_DATA_DIR=/tmp/opencode/probe-integrity-06` and a unique SQLite path per probe. The workspace `bun` repair was verified first with `bun run farmbench smoke --seed 1`: `smoke_completed`, `phasesAdvanced: 4`, final clock day 2 / morning / 4 ticks. No report value was hand-authored; probes live under `/tmp/opencode/probe-integrity-06/`.

| Probe | Command / entry point | Observed result |
|---|---|---|
| Environment | `bun run farmbench smoke --seed 1` | exit 0; `m0_noop_clock_smoke`, 4 phases, state hash `e4f7b0d0…35b58e8a` |
| Orientation | `orientation.ts` (createRun → createSession → `invokeTool(get_observation)` + `TOOL_REGISTRY`) | observation `ok:true`, 31 keys, **no** hash/integrity/snapshot key; 408 tools, `get_ledger`/`get_snapshot`/`get_integrity` absent; `get_events` present; `activity.postings` has 1 row at open |
| Commit + replay + tamper | `persistence.ts` (12 `endPhase` + `store.commitPhase`) | 17 postings committed, 13 snapshots, `replayHashesMatch:true`; state-snapshot tamper → `PersistedDataError/STATE_HASH_MISMATCH`; ledger-row tamper → **no throw** on `readRun` or `readSnapshotStates` |
| Guard narrowness | `guard.ts` (`persistLedgerAndEvents` after in-place edits) | in-place edit same length: `threw:null`; append + edit old: `threw:null`; shrink below watermark: `threw:"ledger posting POST-000001 changed after commit"` |
| Event commit + tamper | `events-guard.ts` | event row written with payload, **no hash column**; in-place event edit `threw:null`; event-row tamper → no read throws |
| Fixed-seed 365-day year | `full-year-v2.ts` (1460 × `endPhase` + commit, retention 8) | ticks 1460 (year 1 day 1 morning), **393** postings and **3** events committed, `dbPostingRows:393`, `dbEventRows:3`, `framesHashConsistent:true` |
| Replay reproduction | `replay-check.ts` (readonly reopen) | last frame tick 1460 / 393 postings / 3 events, `readLatestSnapshot` and `readRun` both 393/3, all 8 retained frame hashes valid |
| Mutation attempt | `full-year.ts` (5 invented rewrite tools via `invokeTool`) | all five return `ok:false`, `code:"UNKNOWN_TOOL"` |

Note: a first dispatcher-driven 365-day attempt (`full-year.ts`) stalled at tick 974 because repeated `end_phase` calls hit the phase round budget (731 ok / 729 rejected). The season probe therefore advances the canonical clock with `endPhase` (the same path the reference drivers use) while committing through the public `RunStore.commitPhase` method. Both attempts observed the same 3 seeded events.

## Stage documents

1. [Orientation](01-orientation.md) — what an agent can see about committed rows and integrity before mutating.
2. [Posting commit](02-posting-commit.md) — `persistLedgerAndEvents` append path and content fixation.
3. [Row parsing](03-row-parsing.md) — `parseSnapshotRow` tamper detection.
4. [Event commit](04-event-commit.md) — events through the same append path.
5. [Mutation probe](05-mutation-probe.md) — rewriting a committed row through any public path.
6. [Tamper evidence](06-tamper-evidence.md) — altered row fails vs is silently accepted.
7. [Replay read](07-replay-read.md) — reload reproduces original rows.
8. [Evidence and settlement](08-evidence-and-settlement.md) — 365-day observable outcome.

## Top 3 findings

1. **Critical** — ledger and `events` rows carry no per-row hash and no read-time verification; direct row tamper is silently accepted by every public read (`migrations.ts#ledger/events`, `snapshot-storage.ts#parseSnapshotRow`).
2. **High** — the documented "reject any post-commit edit" guard only fires on a rollback that shrinks the array below the watermark; in-place edits of committed postings/events pass silently (`snapshot-storage.ts#persistLedgerAndEvents:141-197`).
3. **High** — no tool or observation exposes committed history or integrity metadata, so the agent cannot verify immutability through its own surface (`observe.ts#buildObservation`, `tools/registry.ts#TOOL_REGISTRY`).

## Documentation grounding

Design intent read: every non-test `lat.md/*.md` file plus root `README.md` (per prompt §1; `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**` excluded). Primary anchors: `lat.md/persistence-formats.md#Snapshot storage module:43-47` (append-only + post-commit rejection claim), `lat.md/provenance-integrity.md#Snapshot integrity:13-17` (re-verify on every read), `lat.md/persistence.md#Run store:7-11` (content-hashed snapshots), `lat.md/validity.md` (integrity surfaced on read), `lat.md/finance.md#Ledger:7-11` (double-entry posting), `lat.md/tools.md#Observations:19-24` and `lat.md/tool-domains.md#Schema fallbacks:31-35` (agent-visible state and enabling schema), `lat.md/design-decisions.md#Immutable state:19-23`, `lat.md/cli-and-operations.md#Verification depth:37-41`.

See [findings-and-fixes.md](findings-and-fixes.md) for the full severity-ranked list with exact fixes.
