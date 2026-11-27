# Schema-version migration gate farmer — audit index

**Lens:** unsupported schema versions are rejected and forward-only migrations run before any snapshot read or commit.
**Persona:** an AI agent running a fixed-seed (`--seed 1`) season, committing each phase, then using the cited persistence test harnesses to open the store at a legacy version and a future version and attempt a snapshot read and a commit through each.
**Evidence policy:** all claims **source-verified** from current `src/` and cited test source. No runtime probe executed (`bun` unavailable); no `--seed 1` dispatcher run, store open, or `bun test` invocation is claimed.

## Documents (one per stage)

| Stage | File | Verdict |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Partial — version not agent-visible; two distinct version numbers |
| 2. Version read | [02-version-read.md](02-version-read.md) | Works |
| 3. Legacy-store probe | [03-legacy-store-probe.md](03-legacy-store-probe.md) | Works — forward migrations + backfills |
| 4. Future-store probe | [04-future-store-probe.md](04-future-store-probe.md) | Works — rejected |
| 5. Watermark gate | [05-watermark-gate.md](05-watermark-gate.md) | Works; legacy rows still un-hashed |
| 6. Snapshot read | [06-snapshot-read.md](06-snapshot-read.md) | Works |
| 7. Commit gate | [07-commit-gate.md](07-commit-gate.md) | Works |
| 8. Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Works in source; probe blocker |

**Ranked findings:** [findings-and-fixes.md](findings-and-fixes.md).

## Design docs consulted (non-test `lat.md` only)

`lat.md/persistence-formats.md#Snapshot storage module` and `#Migrations module`, `lat.md/invariants.md#Invariant hub`, `lat.md/persistence.md`, plus root `README.md` and the remaining non-test design docs. `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**` not read.

## Headline conclusion

The gate is live and correct at the SQLite store boundary: `openRunStore` migrates forward for writable handles and asserts exact-current schema for read-only handles; `migrate` rejects any `user_version > MIGRATIONS` latest (v10). The prompt's suspected `>= 5` bypass does not occur on any normal read path because migration always precedes handle return. The important semantic trap is that `assertStateInvariants`'s `schemaVersion === 1` gate checks the **FarmState envelope version**, not the SQLite `user_version`; it cannot reject a legacy/future *store*.
