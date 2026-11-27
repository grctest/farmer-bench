# Stage 1 — Orientation

**Design claim.** `lat.md/persistence-formats.md#Snapshot storage module` says committed rows are hash-bound and `lat.md/provenance-integrity.md#Snapshot integrity` says every read re-verifies. The agent persona needs to *see* committed rows and their integrity metadata before it mutates anything.

**Source-verified surface.**
- `src/farmbench/engine/observe.ts#buildObservation` (`:2280`) is the agent's main view. It composes `buildObservationContext`/`buildObservationTail`, and exposes a `postings` field (`observe.ts:2181`, `:2342`) that is a *day posting observation* — a projection of postings, not their stored rows or digests.
- A grep of `engine/observe.ts` finds no `stateHash`, `row_hash`, `watermark`, `integrity` or `ledgerClosed` field. `finance` in the observation carries only `cashCents`, `debtCents`, `operatingLineCents`, `navCents` (`observe.ts:2458-2468`).
- The authoritative row/hash data exists behind the store: `src/farmbench/persistence/snapshot-storage.ts#readLedgerRows` (`:267`), `#readEventRows` (`:277`), `#readSchemaVersion` (`:23`), `#readWatermarks` (`:111`), and `src/farmbench/engine/facade.ts#snapshot` (`:385`) returns `stateHash` via `#stateHash` (`:397`). These are exported through the store/`public/` barrels but **no registered tool wraps them** (no `get_integrity_status`/`get_watermark_status` tool exists in `tools/registry/**`).
- Enabling tools are present: `src/farmbench/tools/input-schema-fallbacks.ts` supplies handler-key aliases so native and provider calls agree, and `buildObservation` attaches `enablingTool` to actionable notices (e.g. `observe.ts` notice views), so the agent is not blocked from acting.

**What works.** The agent can see postings and finance state through `get_observation`, and enabling tools resolve correctly.

**What is broken/missing (agent view).** The agent cannot see the canonical state hash, per-row hashes, the append watermark, or the schema version through the public tool surface. It therefore cannot form the hypothesis "this row changed after commit" from observation alone — it must mutate first and observe a rejection/error.

**Fix.** Add a read-only `get_integrity_status` tool in `src/farmbench/tools/registry/` that returns `{schemaVersion: readSchemaVersion(db), postingWatermark, eventWatermark, stateHash: snapshot(run).stateHash, ledgerRowCount, eventRowCount}` from the session store, and add a compact `integrity` block to `Observation` carrying `stateHash` and `ledgerClosed`.

**Evidence class:** source-verified (static trace of `observe.ts` and tool registry). No runtime probe run (bun unavailable).
