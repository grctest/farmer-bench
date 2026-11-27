# Schema-version migration gate farmer — readiness audit index

Scope: one narrow systems lens — **are unsupported schema versions rejected, and do forward-only migrations run before any snapshot read or commit, observably and correctly?** The audit runs a fixed `--seed 1` season with a per-phase committing store, then opens the store at a legacy version and a future version and attempts a snapshot read and a commit through each. It does not audit broad farm profitability, enterprise tech trees, or the farm's home life / succession (out of scope per section 5). Every documented guarantee was treated as suspect until a live caller and an observable effect were shown.

## Probe setup

All results below are from real command/probe runs against the working tree; no value was hand-authored. A separate unique data directory was used for every probe. The `/tmp` tmpfs was full (0 bytes free), so probe scripts and the `FARMBENCH_DATA_DIR` were placed under `/workspace/.opencode-scratch/probe-integrity-11` / `-data` instead of the suggested `/tmp/opencode/probe-integrity-11`; this is the only environment deviation. No transient parse failure from an external edit occurred, so no tree mirror was needed. `src/`, `tests/`, and `lat.md/` were not modified.

| Probe | Command | Observed |
|---|---|---|
| Toolchain + smoke | `bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phases, terminal `day 2 / morning / ticks 4`, hash `e4f7b0d0…` |
| Persistence suites | `bun test tests/unit/persistence/run-store.test.ts tests/unit/persistence/integrity.test.ts` | 21 pass, 0 fail, 85 assertions |
| Full seed-1 season | `probe-season-full.ts` (`createRun({seed:'1'})` → `createSession(store)` → `end_phase`/`reflect` → `scoreRunAtStop`) | 1460 ticks (`yearIndex 1, day 1, morning`), 1825 snapshots, 1824 day logs, 2550 transcript rows, `user_version` stayed 9, `readRun` ok, outcome `completed` |
| Version inventory | `probe-store-gate.ts` (MIGRATIONS + version.ts) | `MIGRATIONS = [1..9]`, latest `9`; public `SCHEMA_VERSION = 1`; `singleSourceOfTruthMatchesPublicConstant: false` |
| Fresh + legacy writable | `probe-store-gate.ts` (v1 legacy store with snapshot → `openRunStore` writable) | `1 → 9` before any read; `readRun` seed `legacy-seed`; commit succeeded (1 day-log row) |
| Legacy read-only | `probe-store-gate.ts` (`openRunStore(path,{readonly:true})` on v1) | throws `run store schema 1 must be migrated to 9 before read-only access`; `user_version` unchanged (1) |
| Future rejection | `probe-store-gate.ts` (`PRAGMA user_version = 999`) | writable and read-only both throw `run store schema 999 is newer than supported schema 9` |
| Per-operation gate | `probe-read-bypass.ts` (open at 9, then mutate `store.db` `user_version`) | at `999` and at `1`: `readRun` **succeeded** and `commitPhase` **succeeded** |
| Invariant-on-read | `probe-read-bypass.ts` (set `schemaVersion:2` + recompute matching hash) | `readRun` succeeded with `schemaVersion:2`; explicit `assertStateInvariants` threw `state schemaVersion must be 1` |
| Orientation/tool scan | grep of `src/farmbench/tools/**` for `user_version|MIGRATIONS|schema.?version` | no tool or observation field exposes the store version or latest supported version |

## Stage documents

1. [Orientation](01-orientation.md) — what an agent can see about the current and latest supported schema version.
2. [Version read](02-version-read.md) — `readSchemaVersion` and the authoritative `PRAGMA user_version`.
3. [Legacy-store probe](03-legacy-store-probe.md) — forward migration before any snapshot read.
4. [Future-store probe](04-future-store-probe.md) — rejection of a newer-than-supported schema.
5. [Watermark gate](05-watermark-gate.md) — the v5 `>= 5` gate and whether a legacy row bypasses it.
6. [Snapshot read](06-snapshot-read.md) — read entry points and the migration/assert gate.
7. [Commit gate](07-commit-gate.md) — phase commits and the version check.
8. [Evidence and settlement](08-evidence-settlement.md) — seed-1 year plus the persistence test harness.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **High** — the version gate runs only at store open, not before each read/commit; after open, a future (`999`) or legacy (`1`) `user_version` still allows `readRun` and `commitPhase` to succeed via the exposed `store.db`.
2. **High** — `assertStateInvariants`' `schemaVersion === 1` gate is not on the persisted-read path: a snapshot with `schemaVersion:2` and a matching hash loads successfully, contradicting "invariants run on every persisted read."
3. **Medium** — public `SCHEMA_VERSION = 1` contradicts the real supported DB version (`MIGRATIONS` latest `9`); no tool or observation exposes either value to the agent.

## Documentation grounding

Design intent read: all 60 non-test `lat.md/*.md` files plus root `README.md` (per section 1; `lat.md/tests/**`, `.cache`, `plans/`, `deferred/` excluded). Primary anchors: `lat.md/persistence-formats.md#Snapshot storage module`, `lat.md/persistence-formats.md#Migrations module`, `lat.md/invariants.md#Invariant hub`, `lat.md/persistence.md#Run store`, `lat.md/simulation.md#Farm state and invariants`, `lat.md/public-api.md#Versioning`, `lat.md/provenance-integrity.md#Snapshot integrity`, `lat.md/cli-and-operations.md#Verification depth`.
