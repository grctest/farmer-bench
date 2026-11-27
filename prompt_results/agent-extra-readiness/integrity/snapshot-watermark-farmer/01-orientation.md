# Stage 1 — Orientation

**Design claim.** `lat.md/persistence-formats.md#Snapshot storage module` describes per-run append watermarks and `lat.md/runner-internals.md#Concurrency and commit helpers` describes checkpoint ids merged by `commitSessionPhase`. The agent should see current cursor values before committing.

**Source-verified state.**
- The authoritative cursor values live in `run_meta.posting_watermark / event_watermark`, read by `src/farmbench/persistence/snapshot-storage.ts#readWatermarks` (`:111-126`) and written by `#writeWatermarks` (`:129-140`).
- `buildObservation` (`engine/observe.ts:2280`) exposes finance state (`cashCents`, `debtCents`, `operatingLineCents`, `navCents`, `observe.ts:2458-2468`) but no watermark/cursor fields; a grep of `observe.ts` finds no `watermark` symbol.
- There is no registered `get_watermark_status` tool in `tools/registry/**`. The only access is through store/barrel exports (`public/persistence.ts`).
- Enabling tools are available: `tools/input-schema-fallbacks.ts` supplies the generated argument keys, and `buildObservation` attaches `enablingTool` hints to notices, so the agent can still act.

**What works.** Checkpoint ids (day-log/snapshot/transcript) are merged into the session's `lastCommitted` by `commitSessionPhase` (`session-commit.ts:62-75,104-107`) and are part of the session, but they are not surfaced in an observation view either.

**What is broken/missing.** The agent cannot read `posting_watermark`/`event_watermark` or the store schema version through the public tool surface, so it cannot verify "advanced exactly once" from inside a season.

**Fix.** Add `get_integrity_status` (as in the immutability lens) returning `readSchemaVersion(db)`, `readWatermarks(db, runId)`, and `session.lastCommitted`, plus an `integrity` block in `Observation`.

**Evidence class:** source-verified. No runtime probe run (bun unavailable).
