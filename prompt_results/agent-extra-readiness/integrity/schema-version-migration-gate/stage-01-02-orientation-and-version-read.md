# Stages 1-2 - Orientation and version read

Lens: does the agent see the store's schema version and the latest supported version, and is
`readSchemaVersion` authoritative on every path?

## Stage 1 - Orientation

**What the docs say.** `lat.md/persistence-formats.md#Snapshot storage module` and
`#Migrations module` describe the migration table as the version contract;
`lat.md/invariants.md#Invariant hub` describes the state `schemaVersion` gate.

**What the agent sees.** Schema version is not part of the tool surface. It appears only in
errors raised at store open (`run-store.ts:824-828`, `862-870`) and in test/CLI diagnostics.
An agent playing through tools never sees the version; it only experiences the rejection if a
store is unsupported. That is acceptable for a run-time agent (the gate is fail-fast at open),
but it means "does the agent see the version" is answered: no, and no tool is offered to ask.
`get_observation` and the finance tools do not expose store schema version
(`src/farmbench/engine/observe.ts`, `tools/registry/finance.ts`).

**Verdict.** Works as a fail-fast gate; no agent-facing readout. Not a finding because the
version is not state the agent can act on - the store either opens or refuses.

## Stage 2 - Version read

**What the code does.** `src/farmbench/persistence/snapshot-storage.ts#readSchemaVersion`
(`snapshot-storage.ts:22-27`) prepares `PRAGMA user_version` through the statement cache and
returns `row.user_version`. It has no other branch, so it is authoritative for the database
it is given.

**Live callers.**

- `run-store.ts:30` imports it; `migrate` (`:822`) and `assertCurrentSchema` (`:860`) compare
  it against `MIGRATIONS[MIGRATIONS.length - 1]?.version`.
- `snapshot-storage.ts:149` (`hasWatermarks = readSchemaVersion(db) >= 5`) and `:163`
  (`hasRowHashes = readSchemaVersion(db) >= 10`) select column sets.

**Verdict.** Works. The only weak point is that "latest" is derived from the last array
element's hand-written `version` field rather than the array index (SVM-01).
