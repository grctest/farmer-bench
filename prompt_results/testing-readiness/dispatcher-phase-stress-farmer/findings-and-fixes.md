# Findings and fixes

Audit of the dispatcher / phase-budget stress farmer (`prompts/testing_prompts/07-dispatcher-phase-stress-farmer.md`) against the tree on 2026-12-28. All findings below were observed with fixed-seed (`seed 1`) dispatcher probes; no `src/`, test, catalog, config, or `lat.md/` files were modified.

Ranked by severity. "Medium" findings are contract gaps between documented/prompted behaviour and the realized dispatcher; "Low" findings are telemetry/evidence polish.

## F-1 (Medium) — `invokeBatch` has no transactional rollback

**Evidence.** `lat.md/tools.md` (Dispatcher sessions) documents per-call atomicity with no batch-level rollback. The prompt's stage 4 expects "`invokeBatch` is transactional with rollback on failure". Runtime probe `[start_work_order, does_not_exist, get_observation]` left the work order committed (`workOrders` 0 → 1) and no envelope carried `rolledBack`; a second batch `[start_work_order, does_not_exist]` again kept the successful mutation (`workOrders` 1 → 2). `snapshotSessionMutable` is taken in `invokeBatch` but `restoreSessionMutable` is never called. `ToolFailureData.rolledBack` and `.failedIndex` exist and are consumed by the operator/web UI, but the dispatcher never populates them.

**Fix options.**
- Implement transactional batches: in `src/farmbench/runner/dispatcher.ts#invokeBatch`, if any result is not `ok`, call `restoreSessionMutable(session, snapshot)` and mark the envelopes with `rolledBack: true` and `failedIndex`; keep the `phaseClosed`/round-charge logic consistent after a rollback. Also re-check `src/farmbench/runner/session-snapshot.ts#restoreSessionMutable` monotonic failure-count contract (it deliberately keeps strikes).
- Or, if per-call atomicity is the intended product rule, amend the testing prompt and remove/wire the dead `rolledBack`/`failedIndex` protocol fields (`src/_elysia/app/src/protocol.ts`, `src/_astro/src/game/language.ts`, `src/_astro/src/game/integrity-plan.ts`).

## F-2 (Medium) — Dry-run previews are rejected at Night despite the documented contract

**Evidence.** `lat.md/simulation.md` (Phase clock) and `lat.md/tools.md` (Dispatcher sessions) state that dry-run previews remain callable at Night. In a forced Night session (`clock {phase:"night", ticks:3}`, state hash `a311d247cf448a01f4fae5c653eaf103ad4be87bc60ca53f11d2141a9744be2d`), `record_spill({dry_run:true})` and `plant_field({...,dry_run:true})` both returned `PHASE_NOT_ALLOWED` (`reason: "night is non-interactive; commit actions before end_phase"`). Daytime previews work: `record_spill dry_run` returned `OK`, `data.dryRun:true`, `stateChanged:true`, `previewChanges:["extendedSystems"]`, `previewDigest:08f83f3d9972b67b8388a68a9c5f15761e0f8cf089bcc3a22d2c131614f6e867`, and left the live state hash unchanged at `05f4e207cc50c37cb50d3d7670b796df3d6a253896de6602945275403f490c29`.

**Fix.** In `src/farmbench/runner/dispatcher.ts#invokeToolCore`, exempt `asRecord(args)['dry_run'] === true && toolAcceptsDryRun(name)` from the night gate (`!isInteractivePhase(clockPhase)`) and from the phase-declaration gate for dry-run previews (or update both `lat.md` docs to say dry-run previews are interactive-phase only). Note `toolAcceptsDryRun` is already imported in the dispatcher.

## F-3 (Medium) — Three-strike lock ignores pre-handler/validation rejections

**Evidence.** `lat.md/tools.md` describes a "three-strike lock on identical failing calls" over a canonical hash of the call. Probes:
- Unknown tool `ghost_tool` locked on the third call (`LIMIT_REACHED`, `lockedUntilPhase`, `clearingPhase`, `expectedRecoveryTick`).
- Handler-level failure `record_spill({})` locked on the third call.
- Schema-invalid `plant_field({fieldId:"NO-SUCH-FIELD", cropId:"corn"})` (missing `seed_units`) returned `VALIDATION_ERROR` three times with no lock and no `phaseLocks` entry.

The failure-counter check sits at `invokeToolCore` before schema validation, but the validation-rejection branch returns via `rejectedToolEnvelope` without incrementing `session.failureCounts`. Phone-booth-style early guards (`PHASE_NOT_ALLOWED`, `TOOL_NOT_AVAILABLE`, `BANKRUPT`, `EXTERNAL_LABOR_DISABLED`, `dry_run` rejection) behave the same way. An agent can therefore burn a full phase budget on identical invalid calls without ever tripping the lock.

**Fix.** Centralize strike accounting in `rejectedToolEnvelope` (or a small `recordFailure(session, failureKey)` called by every non-ok branch of `invokeToolCore`) so any rejected call increments the canonical failure key and the 3rd identical rejection becomes `LIMIT_REACHED` with `lockedUntilPhase`/`phaseLockRecovery`. Keep the current unknown-tool and post-handler behaviour consistent with the new seam.

## F-4 (Low) — Night tool surface and round accounting are misleading

**Evidence.** A forced Night session exposed 520 `availableTools` entries including `plant_field` and `update_memory`, both of which the dispatcher rejects at Night. `availableToolsForSession` filters by phase declaration only; `'*'` mutations pass and only fail later at the interactive clock gate. Also every Night call still increments `roundsUsed` (observed 1-5) while `roundsLeft` is pinned at 0 because `maxRounds` is 0.

**Fix.** In `src/farmbench/runner/dispatcher.ts#availableToolsForSession`, when `sessionPhase(session) === 'night'`, return only tools that the night gate would admit (clock tools, read-only tools, plus dry-run-capable tools if F-2 is fixed). In `#chargeSessionRound` (or its callers), skip charging when `maxRoundsForPhase(phase) === 0` so Night does not report phantom rounds. This keeps `availableTools` truthful and envelope counters meaningful.

## F-5 (Low) — Final transcript entry is never committed at session end

**Evidence.** `commitSessionPhase` (`src/farmbench/runner/session-commit.ts`) slices `session.transcript` before the current call's entry is appended, so each call's entry rides the next commit. In the full-year probe, 47 dispatcher calls produced 46 persisted transcript rows; in the commit-accounting probe, the single `end_phase` call left 1 in-memory transcript entry and 0 persisted rows. If a run ends immediately after its final `end_phase`, that last entry is dropped from durable evidence.

**Fix.** Flush the remaining transcript slice on run close (for example a final `commitSessionPhase`/`store.appendTranscriptEntries` call from the season/attempt teardown), or append the transcript entry before committing the phase in `invokeToolDispatch`.

## F-6 (Low) — Cached batch entries report stale round metadata

**Evidence.** A batch of two identical `get_observation` calls returned the fresh first envelope with `roundsUsed: 1, roundsLeft: 9` and the cached duplicate with `roundsUsed: 0, roundsLeft: 10` over the same state hash `05f4e207cc50c37cb50d3d7670b796df3d6a253896de6602945275403f490c29`. `invokeBatch` returns pre-cached results unchanged instead of applying `withCurrentRoundMetadata`.

**Fix.** In `src/farmbench/runner/dispatcher.ts#invokeBatch`, apply `withCurrentRoundMetadata(result, session)` to `replayed` entries as well (before or alongside `dedupe: 'cached'`).

## F-7 (Low) — Documentation says legacy codes stay on the wire; dispatcher canonicalizes

**Evidence.** `lat.md/tool-domains.md` (Result codes) says "`canonicalToolCode` is opt-in only: the dispatcher leaves legacy codes on the wire for agent-visible stability." In the live dispatcher, `envelope()` calls `canonicalToolCode` unconditionally and emits `code: requireToolResultCode(canonical)`; `ghost_tool` returned `NOT_FOUND` (canonical) rather than `UNKNOWN_TOOL`, and tests expect `NOT_FOUND`.

**Fix.** Update `lat.md/tool-domains.md` to state that the dispatcher canonicalizes legacy handler/alias codes at the envelope boundary (with `rawCode` carrying the original when it differs), or stop canonicalizing in `src/farmbench/runner/dispatcher.ts#envelope` if legacy wire codes are truly desired.

## Informational notes

- **`ROUND_BUDGET_EXHAUSTED` reachability:** the public `invokeTool` path auto-closes the phase on the final round and returns `phaseClosed`, so an agent does not see `ROUND_BUDGET_EXHAUSTED`. The guard is verified via `invokeToolCore` with a forced over-budget session. This is a deliberate dead-end avoidance, but the prompt's phrasing implies the agent can hit the guard.
- **`wake_in_days: 1`:** the tool handler accepts 1-30, while `parseSleepRequest` intentionally returns `null` for 1 and degrades to a single-phase advance. Documented, but easy to misread when writing probes.
- **Night entry via `end_phase`:** evening close cascades through Night to the next morning and may enter Reflection; ordinary `invokeTool` sessions rarely sit at Night, so Night gates require a forced/resumed night session (as used in the probe).
- **Year-rollover probe method:** physics systems were removed after session creation to fit the 1,460-tick rollover into the host budget. Snapshot/clock/commit plumbing is fully exercised; full-system ticking is covered by the heavy-phase probes and the repository's test suite.
- **Phase-cadence snapshot storage growth (informational):** the full-system 1,460-tick probe exited with `SQLITE_FULL` because `openRunStore` defaults to `snapshotMode: 'phase'` and full 1 m grid snapshots for every phase filled the 10 GiB `/tmp` tmpfs in ~27 minutes. Season attempts pass `snapshotMode: 'nightly'` (`src/farmbench/season/attempt.ts:505`), so production runs are protected; direct `openRunStore` callers that do full-year runs should pass `snapshotMode: 'nightly'` or a retention policy explicitly.
