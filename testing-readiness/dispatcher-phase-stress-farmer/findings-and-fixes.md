# Findings and fixes — dispatcher / phase-budget stress farmer

**Analysis-only.** Every fix below is a prose proposal; no source, rule, golden, fixture, or `lat.md/` file was edited. Severity follows `agent-readiness-v2/README.md#Severity legend` (Critical / High / Medium / Design; Low added for local clarity). All findings are from current source + seed-1 probes, not from stale v2 line numbers.

## Severity-ranked findings

### F-01 — Medium — `dry_run` previews are rejected at Night; documented safe-preview path does not exist

**Where:** `src/farmbench/runner/dispatcher.ts#invokeToolCore` Night gate (`:913-934`) has no `dry_run` branch; `dry_run` validation at `:881-896` only rejects unsupported tools. `src/farmbench/tools/dry-run.ts#invokeDryRun:27-57` implements cloned-state previews but is only reachable through `withDryRun`-wrapped tools in `DRY_RUN_DOMAINS` (`src/farmbench/tools/registry.ts:187-198`).

**Evidence (probe3b, fresh Night session):** `roll_forward_contract`, `cancel_forward_contract`, `claim_force_majeure` each with `dry_run:true` → `PHASE_NOT_ALLOWED` (phase `night`), not a preview. `update_memory {dry_run:true}` → `VALIDATION_ERROR` (`/dry_run` not supported). Reads and `end_phase` at Night → `OK`. This contradicts `lat.md/simulation.md#Phase clock` ("dry_run previews … remain callable") and prompt §3.2.

**Fix (prose):** At `invokeToolCore`, when `args.dry_run === true && toolAcceptsDryRun(name)`, route to `invokeDryRun(tool, session.run.state, args, context)` against a clone and return the `dryRun` preview envelope *before* the Night gate, without ever calling `tool.invoke` on real state. Keep the `VALIDATION_ERROR` for unsupported domains. Alternatively, if Night previews are intentionally disallowed, update `lat.md/simulation.md#Phase clock` and prompt §3.2 to state that previews are rejected at Night. Add a regression asserting a Night `dry_run` preview never mutates state and returns either a preview or `PHASE_NOT_ALLOWED` consistently with the chosen contract.

**agent-readiness-v2 relevance:** `crops-only-farmer/findings-and-fixes.md` **F-07 (High)** — the old bug let `dry_run:true` skip `PHASE_NOT_ALLOWED` and invoke handlers on real state. The mutation hazard is fixed; the fix removed the documented preview capability, so v2's README claim (`:19`) and `adaptive-strategy-switching-farmer/stage-5-…:8` are now stale. Do not reintroduce the bypass.

### F-02 — Medium — Failed `invokeBatch` attempts are erased from operator telemetry

**Where:** `src/farmbench/runner/dispatcher.ts#invokeBatch:1344-1356` calls `restoreSessionMutable` on `!result.ok`; `src/farmbench/runner/session-snapshot.ts#restoreSessionMutable:125` truncates `session.transcript`; `src/farmbench/runner/dispatcher.ts#sessionOperatorTelemetry:451-479` derives `toolCallCounts`/`errorCodeCounts` solely from that transcript.

**Evidence (probe2):** A 3-call batch whose 2nd call failed returned `[OK, UNKNOWN_TOOL]`, rolled state back exactly (`beforeHash === afterHash === e2187602…`), but telemetry afterward was `toolCallCounts:{get_observation:1}`, `errorCodeCounts:{}`, `transcriptLength:1` — the failed `UNKNOWN_TOOL` attempt and both memory calls left no trace. Prompt §3.4 requires "telemetry records attempts."

**Fix (prose):** Add a bounded, non-rolled-back attempt telemetry ledger to `ToolSession` (e.g., `attemptCounts: Map<string, number>` and `attemptErrorCodes: Map<string, number>`) incremented in `invokeToolInternal`/`invokeBatch` before rollback, and merge it into `SessionOperatorTelemetry`. Keep transcript rollback intact for state/DB consistency. Add a dispatcher test asserting a failed batch still increments the error-code count for `UNKNOWN_TOOL`.

**agent-readiness-v2 relevance:** No v2 folder records this; `custom-hire-operator-farmer/findings-and-fixes.md:123-126` (F16) confirms rollback triggers only on `!result.ok` but does not check telemetry. New relative to those audits.

### F-03 — Medium — `lockedUntilPhase` is a fixed string, not an actionable phase

**Where:** `src/farmbench/runner/dispatcher.ts:863` and `:1038` — `lockedUntilPhase:'next phase'` in `LIMIT_REACHED` data. No other occurrence in `src/`; `src/farmbench/engine/observe.ts#buildObservation` does not publish it.

**Evidence (probe1/probe3):** 3 identical unknown-tool calls → `LIMIT_REACHED` with `lockedUntilPhase:'next phase'`; lock clears after a single `end_phase`. The agent can infer clearing only from a generic string, not from a phase label or tick.

**Fix (prose):** Derive the next phase from `session.run.state.clock.phase`/`sessionPhase(session)` and emit a typed `lockedUntilPhase` (the `Phase`/`SessionPhase` value), plus `lockedUntilTick` or `clearsOnPhaseAdvance:true`. Update `lat.md/tools.md#Observations` to describe the structured field. Add a probe asserting the reported phase equals the clock phase after the next advance.

**agent-readiness-v2 relevance:** `custom-hire-operator-farmer/findings-and-fixes.md` F16 (3-strike lockout) and `perennial-orchard-vineyard-farmer/stage-3-annual-care.md:24` (cites `lockedUntilPhase` as the convention) — both benefit from a structured signal.

### F-04 — Low — Sleep/year-end transcript tails commit one phase late

**Where:** `src/farmbench/runner/session-commit.ts#commitSessionPhase:54-59` takes the transcript slice before `recordTranscriptEntry` appends the current call (`src/farmbench/runner/dispatcher.ts:775-781`); the sleep path commits all phases inside `invokeToolCore` before the entry is recorded.

**Evidence (probe3):** 3-day sleep committed 12 day logs + 13 snapshots (ticks 0–12) but `transcriptCount:0` immediately after; a following read still showed 0; only the next `end_phase` flushed 2 entries (the sleep call at tick 0, the read at tick 8). If a run ends right after sleep, that call's transcript is never persisted.

**Fix (prose):** In the sleep branch of `invokeToolCore` (`:1208-1236`), append the transcript entry (or call a final `commitSessionPhase` after `recordTranscriptEntry`) once `advanceSleepDays` returns, so the sleeping call's entry is included in a commit. More generally, add an end-of-run flush of the uncommitted transcript tail. Add a persistence regression asserting one transcript entry per dispatched call immediately after a sleep/terminal phase.

**agent-readiness-v2 relevance:** Telemetry/transcript lens; `solo-diy-farmer`, `large-crew-multi-foreman-farmer` depend on transcripts for evidence, but no v2 folder isolates this lag.

### F-05 — Low — Two recoverable result codes still classify as `error`

**Where:** `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES:398-422` omits `NO_OFFER` and `OWNER_CAPABILITY_BLOCKED`; `src/farmbench/tools/registry-types.ts#toolStatusForCode:263-280` therefore returns `error`.

**Evidence (probe2):** matrix shows `NO_OFFER → error`, `OWNER_CAPABILITY_BLOCKED → error`, while the six formerly-broken CE-7 codes and both auction codes now correctly return `rejected`. `NO_OFFER` is a normal outcome of `record_ancillary_income` on an opening farm; `OWNER_CAPABILITY_BLOCKED` is emitted directly by `invokeToolCore` (`:954-970`).

**Fix (prose):** Add `NO_OFFER` and `OWNER_CAPABILITY_BLOCKED` to a recoverable set consulted by `toolStatusForCode` (extend `DOMAIN_REJECTION_CODES`, or introduce `RECOVERABLE_RESULT_CODES` as the CE-7 fix proposed). Keep `HARNESS_ERROR` as the only `error` for faults. Add boundary tests for both codes.

**agent-readiness-v2 relevance:** Same taxonomy pattern as `certified-organic-ecosystem-farmer/findings-and-fixes.md` **CE-7** (now fixed for six codes) and `risk-first-insurance-farmer` code classification; this is the residual.

### F-06 — Low — `get_observation` is excluded from reflection while other reads are allowed

**Where:** `src/farmbench/runner/dispatcher.ts#availableToolsForSession:409-424` — explicit `if (tool.name === 'get_observation') return false;` in the reflection filter.

**Evidence (probe3b):** In reflection, `get_observation → PHASE_NOT_ALLOWED`, but `get_credit_status`, `get_work_orders`, `get_memory → OK`; 126 tools available. The full-year run produced 728 `PHASE_NOT_ALLOWED` responses from this exclusion. No `lat.md` doc publishes the exception.

**Fix (prose):** Either allow `get_observation` as a read-only tool in reflection (it is purely observational), or document the exception in `lat.md/tools.md#Observations` and the reflection prompt so agents stop retrying it. Add a dispatcher test for reflection read visibility.

**agent-readiness-v2 relevance:** `large-crew-multi-foreman-farmer` **CF-7** and `risk-first-insurance-farmer` **RF-16** reported all reads blocked in reflection; current code is **partially fixed** — this single exclusion remains.

### F-07 — Info — `end_day` outside reflection still advances a full extra day

**Where:** `src/farmbench/runner/phase-controller.ts#closeDayIfReflecting:83-100` documents it; `src/farmbench/runner/dispatcher.ts#invokeToolCore:1073-1121` performs the cascade and now includes `skippedDay` in the result (`:1108-1117`).

**Evidence (probe3):** `end_day` on a quiet morning moved day 1 → day 2 with `skippedDay.cause:'end_day outside reflection advances a full day'`. The envelope discloses the skip, so it is no longer silent.

**Fix (prose):** Add an explicit `advanceOneDay` tool, or reject `end_day` outside reflection with `NOT_IN_REFLECTION` and a `skippedDay` preview requiring confirmation. No change made here (prompt §5 forbids changing phase windows).

**agent-readiness-v2 relevance:** `solo-diy-farmer/findings-and-fixes.md` **N2** — source now mitigates via disclosure.

## What held (no fix proposed)

- **Phase budgets** — round limits, `roundsUsed`/`roundsLeft`, `phaseClosed` auto-advance, and 3-strike `LIMIT_REACHED` all enforced; lock cleared at next phase. `PHASE_WINDOWS` unchanged.
- **Night mutations** — `PHASE_NOT_ALLOWED` for mutating tools, `OK` for reads and `end_phase`; no state written at Night (probe state hashes stable).
- **Idempotency** — composite key blocks stale replay; duplicates do not double-post (`post_custom_offer` count stayed 1); `undefined` args return `VALIDATION_ERROR` instead of throwing (v2 CF-10b / forage N3 fixed).
- **Batch rollback** — state, counters, idempotency, grid, and DB watermark restored exactly; `BATCH_TOO_LARGE` and `PHASE_ADVANCEMENT_NOT_FINAL` are retriable rejections.
- **Sleep bounds and per-phase commits** — `parseSleepRequest` clamps 2–30; `MAX_END_DAY_TRANSITIONS=5`; 3-day sleep produced 12 day logs + 13 snapshots with no tick gaps and 0 harness errors.
- **Result-code derivation** — `ok/queued/partial/rejected/error` consistent; CE-7's six codes and LE-17's auction codes now `rejected` (v2 fixed in current tree).
- **Progress** — 5,836 calls / 1,460 ticks → `yearIndex:1/day:1/morning`, 0 harness errors, work order `WO-001` reached `complete`/100% under load.
- **v2 findings re-verified fixed in current source:** crops-only F-07 (dry_run mutation hazard), large-crew CF-7 (mostly) and CF-10b, forage N3, certified-organic CE-7, land-expansion LE-17, custom-hire F16 (3-strike on capped jobs).

## Verification note

`lat check` returned "Check failed" with no diagnostics (MCP wrapper); no `lat` CLI is installed in this workspace, consistent with `agent-readiness/implementation-status.md:190`. No `lat.md/` file was modified by this analysis-only task.
