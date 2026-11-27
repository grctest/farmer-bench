# Stage 2 — Tool invocation

## Question

Does `invokeTool` return documented result codes for a blocked or locked call?

## Intended contract (docs)

`lat.md/error-model.md#Tool result codes` (lines 15-19) says tool results normalize into one canonical code set, that the dispatcher's batch guard returns `BATCH_TOO_LARGE` and `PHASE_ADVANCEMENT_NOT_FINAL` rather than throwing, and that `toolStatusForCode` maps a code to the agent-visible `ok`/`queued`/`partial`/`rejected`/`error` status. `lat.md/tools.md#Dispatcher sessions` (line 17) says `invokeTool` enforces round budgets, bankruptcy gates, validation, idempotency, and transcript recording per call. `lat.md/testing-readiness.md#Guard coverage` counts 3-strike phase locks among holding guards.

## What works

- A repeated identical failing call escalates exactly as documented. With seed 1: `UNKNOWN_TOOL` → `UNKNOWN_TOOL` → `LIMIT_REACHED` → `LIMIT_REACHED`; a real handler failure (`scout_field` on bare `F-001`) gives `NO_CROP` → `NO_CROP` → `LIMIT_REACHED` → `LIMIT_REACHED`. All four envelopes were `ok:false`.
- `LIMIT_REACHED` is a registered boundary code (`src/farmbench/tools/tool-codes.ts#BOUNDARY_RESULT_CODES:65-80`, line 69), so `requireToolResultCode` accepts it and `toolStatusForCode` classifies it as `rejected` (`registry-types.ts:305-323`). The failure data names the tool, gives the reason "third identical failing call locked for this phase", and carries `lockedUntilPhase`.
- The lock is keyed on `name + JSON.stringify(args)` (`dispatcher.ts:936`), so two genuinely different calls do not share a strike — the first exploratory probe (which varied `{probe:i}`) correctly never locked. The lock clears on `end_phase`/reflection close (`dispatcher.ts:1400-1402,1426-1428,1242-1244,1275-1281`): the probe's post-advance call returned `UNKNOWN_TOOL` again.
- Round-budget and phase gates also return structured codes: `get_observation` with `dry_run:true` → `VALIDATION_ERROR`, and `get_observation` in reflection → `PHASE_NOT_ALLOWED` (year probe). Neither throws.

## What is broken or missing for an AI agent

- **`lat.md/error-model.md#Tool result codes` never names the lock codes.** It enumerates taxonomy/canonical aliases but not `LIMIT_REACHED`, `UNKNOWN_TOOL`, or `lockedUntilPhase`; the lock contract appears only in `tools.md#Observations` and `testing-readiness.md#Guard coverage`. An agent (or auditor) reading the error-model doc cannot discover the refusal vocabulary.
- **The lock is strict on argument identity.** An agent retrying with an extra or reordered argument starts a fresh strike budget; the prompt's "three-strike" protection is really "three *byte-identical* failures". This is defensible but undocumented.
- **Enforcement rests on an unadvertised mutable map.** The refusal at `dispatcher.ts:1129-1144` reads `session.failureCounts`, not the `lockedCalls` set that is populated at the same site (see finding F4 and stage 3).

## Fix

1. Document `LIMIT_REACHED`, `UNKNOWN_TOOL`, `PHASE_NOT_ALLOWED`, and the `lockedUntilPhase` field in `lat.md/error-model.md#Tool result codes`, linking `src/farmbench/tools/tool-codes.ts#BOUNDARY_RESULT_CODES` and `dispatcher.ts#invokeToolCore:1129`.
2. Decide and document whether retries with varied arguments should accumulate; if not, state that the lock is per `(tool, args)` pair.
3. Add a `--seed 1` regression test asserting the exact `NO_CROP → NO_CROP → LIMIT_REACHED` sequence and the `rejected` status.

## Evidence citations

`src/farmbench/runner/dispatcher.ts#invokeToolCore:936`, `:1129-1144`, `:1435-1445`; `src/farmbench/tools/tool-codes.ts#BOUNDARY_RESULT_CODES:65-80`; `src/farmbench/tools/registry-types.ts#toolStatusForCode:305`; probes `probe-locks.final.out` (`unknownSequence`, `realToolSequence`, `afterPhaseAdvance`), `probe-year.final.out` (`obsCode`).
