# Schema-version migration gate farmer - agentic readiness audit (re-run)

Fresh audit of the current source for one narrow lens: **unsupported schema versions are
rejected and forward-only migrations run before any snapshot read or commit**. Prompt:
`prompts/extra-prompts/integrity/11-schema-version-migration-gate-farmer.md`. Output:
`prompt_results/agent-extra-readiness/integrity/schema-version-migration-gate/`.
Source-only audit: no dispatcher probe or season was run (runtime not re-probed).

## Verdict

**Pass with gaps.** Every store handle comes from `openRunStore`, which either migrates a
writer forward or asserts the exact current version on a read-only handle, so no snapshot read
or commit happens against a legacy or future schema through the typed API. Gaps: the migration
table has no integrity assertion, the v5/v8 backfills bless unverified legacy state, v10 leaves
historical rows without digests, migration tests skip versions 3 and 5-9, and WAL pragmas run
before the future-version rejection. See `findings-and-fixes.md`
(0 Critical, 0 High, 3 Medium, 3 Low).

## Technical result

- `openRunStore` (`src/farmbench/persistence/run-store.ts:291-323`): read-only calls
  `assertCurrentSchema` (`:305-307`, defined `:859-872`); read-write sets WAL/synchronous then
  `migrate` (`:303-311`, defined `:821-856`).
- `migrate` rejects `version > latestVersion` and applies each missing migration in a
  transaction that bumps `PRAGMA user_version` in the same transaction.
- `readSchemaVersion` is `PRAGMA user_version` through the statement cache
  (`src/farmbench/persistence/snapshot-storage.ts:22-27`) and gates the watermark (`>= 5`) and
  row-hash (`>= 10`) features (`:149`, `:163`).
- `MIGRATIONS` latest version is 10 (`src/farmbench/persistence/migrations.ts:12-205`).
- `assertStateInvariants` rejects `schemaVersion !== 1` (`engine/state/invariants.ts:122`,
  `215`).

## Economic result

This lens changes no settlement or profitability rule; no season was re-run.

## Evidence and method

- Evidence classes: source-verified (file:line), committed-artifact (tests).
- No dispatcher probe was authorized. Fixed setup if run later: seed 1 season, then open the
  store at versions 1..9 and 999 with `tests/unit/persistence/run-store.test.ts` style fixtures.
- Design docs read: `lat.md/persistence-formats.md`, `lat.md/invariants.md`, plus root
  `README.md`.

## Document index

| Stage | Doc |
|---|---|
| 1 Orientation, 2 Version read | [stage-01-02-orientation-and-version-read.md](stage-01-02-orientation-and-version-read.md) |
| 3 Legacy-store probe, 4 Future-store probe | [stage-03-04-legacy-and-future-store.md](stage-03-04-legacy-and-future-store.md) |
| 5 Watermark gate, 6 Snapshot read | [stage-05-06-watermark-and-snapshot-read.md](stage-05-06-watermark-and-snapshot-read.md) |
| 7 Commit gate, 8 Evidence | [stage-07-08-commit-gate-and-evidence.md](stage-07-08-commit-gate-and-evidence.md) |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) |
| Verification | [verification.md](verification.md) |
