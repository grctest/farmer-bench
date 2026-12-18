# Findings and fixes - dispatcher / phase-budget stress farmer

Ranked by severity. Evidence: `runtime-probed`, `source-verified (file:line)`.

## D7-1 - LOW - Night dry-run previews are documented as callable but rejected

- **Evidence class:** `runtime-probed`
- **Where:** `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`dispatcher.ts:1178-1192` phase gate, then `1208` dry-run admission); docs `lat.md/tools.md` and `lat.md/simulation.md#Phase clock`.
- **What:** at Night, `plant_field` with `dry_run: true` returned `PHASE_NOT_ALLOWED` with `reason: night is non-interactive; commit actions before end_phase`. Read-only calls succeeded. The docs promise "read-only reads, `dry_run` previews (which run on cloned state), and phase-advance tools remain callable".
- **Why it matters:** an agent that plans at Night cannot preview a mutation, contrary to the published contract. No state is corrupted - the call is rejected - but the documented workflow is unavailable (and provider sessions also hide M/A/E tools at Night).
- **Exact fix:** in `invokeToolCore`, admit a call when `asRecord(args)['dry_run'] === true && toolAcceptsDryRun(name)` before the phase gate (the dry-run wrapper already runs against a `structuredClone`), or change both doc sentences to say dry-run previews are only callable in phases where the tool itself is available.
- **Positive regression:** `plant_field {dry_run:true}` at Night returns a preview with `stateChanged`/`previewDigest` and leaves the live state hash unchanged.
- **Negative regression:** a non-dry-run mutation at Night still returns `PHASE_NOT_ALLOWED`; `get_finance` still works.

## D7-2 - LOW - Phase-lock telemetry reports two failures for a lock earned by three

- **Evidence class:** `runtime-probed` + `source-verified`
- **Where:** `src/farmbench/runner/dispatcher.ts:1150-1167` (lock branch), `#sessionOperatorTelemetry` (`dispatcher.ts:630-640`).
- **What:** after three identical failing calls, the third response is `LIMIT_REACHED` with `lockedUntilPhase`, but `failureCounts` still holds `2`, so `phaseLocks` publishes `failureCount: 2`. The branch locks on `current >= 2` and returns without storing `current + 1`.
- **Why it matters:** operator telemetry is meant to explain why a tool is locked; a count of two against a three-strike rule looks like a bug to an auditor. Behavior (locking) is correct.
- **Exact fix:** before returning the locked envelope, `session.failureCounts.set(failureKey, current + 1)` (or publish `locked: true` and report the threshold separately).
- **Positive regression:** after the lock, `phaseLocks` shows `failureCount: 3` for that tool.
- **Negative regression:** an unlocked tool with two failures still shows `2` and remains callable.

## D7-3 - LOW - `raw-call-id:` idempotency entries are write-only

- **Evidence class:** `source-verified`
- **Where:** `src/farmbench/runner/dispatcher.ts#rawCallIdKey`/`#rememberRawCallId` (`dispatcher.ts:909-918`), written from every rejection branch (`1104`, `1121`, `1135`, `1164`, `1174`, `1190`, `1205`, `1223`, `1238`, `1260`, `1281`, `1293`, `1324`, `1342`, `1358`, `1379`).
- **What:** no code reads a `raw-call-id:` key. Guard rejections are stored but never replayed or consulted; the phase-scoped content/native keys are the only read path.
- **Why it matters:** dead entries accumulate in `session.idempotency` until the phase clears it, and the apparent "replay protection for guard rejections" does not exist. It also obscures the real lock mechanism (failure counts), which is what actually prevents repeats.
- **Exact fix:** either read the raw key in `invokeToolDispatch` before re-running a rejected call (return the stored envelope), or delete `rawCallIdKey`/`rememberRawCallId` and its call sites.
- **Positive regression (if kept):** a guard-rejected call retried with the same callId returns the identical stored envelope without re-executing.
- **Negative regression:** the content-addressed conflict/cache behavior above is unchanged.

## D7-4 - INFO - Lock telemetry sorts with `localeCompare`

- **Evidence class:** `source-verified`
- **Where:** `src/farmbench/runner/dispatcher.ts:640`.
- **What:** `phaseLocks.sort((l, r) => l.tool.localeCompare(r.tool))`. Telemetry is not hashed, so nothing breaks; it is merely inconsistent with the project's `compareCodeUnits` rule for anything that can reach output.
- **Fix:** use `compareCodeUnits` for stable cross-locale ordering.

## Resolved since the previous report (one line each)

- Batch "transactional rollback" doc mismatch: **resolved** - the current docs state there is no batch-level rollback, matching the code.
- Documented 12-call round cap: **resolved** - the current docs attribute it to the dashboard/session protocol layer, not `invokeBatch`.

## Checks that held (runtime-probed unless noted)

- Nine rounds consumed 1..9; `ROUND_BUDGET_EXHAUSTED` guard at the limit (source-verified for the tenth call).
- Phase auto-close resets rounds, failures, locks, idempotency and callId fingerprints (`closePhaseAtRoundLimit`, source-verified).
- Night rejects mutations with `PHASE_NOT_ALLOWED`; read-only calls run.
- 3-strike lock returns `lockedUntilPhase`, `clearingPhase`, `expectedRecoveryTick`; the lock clears at phase close.
- callId conflict detection and exact-repeat caching prevent stale replay and double posts; conflicts charge no round.
- Batches apply independently, require `end_phase`/`end_day` last, and charge one round per batch.
- `parseSleepRequest` accepts only integer 2..30 and degrades others to one phase; `MAX_END_DAY_TRANSITIONS = 5`.
- Result statuses derive consistently from `toolStatusForCode`.
