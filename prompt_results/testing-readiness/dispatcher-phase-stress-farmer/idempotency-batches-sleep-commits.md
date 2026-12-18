# Idempotency, batches, sleep, result codes, and phase commits

Docs: `lat.md/tools.md#Dispatcher sessions`; `lat.md/simulation.md#Sleep and multi-day advance`; `lat.md/runner-internals.md#Session snapshots and perturbation`, `#Phase advancement module`; `lat.md/tool-domains.md#Result codes`.

Source: `src/farmbench/runner/dispatcher.ts`, `phase-controller.ts`, `phase-advance.ts`, `session-commit.ts`, `src/farmbench/tools/tool-codes.ts`, `src/farmbench/tools/registry-types.ts`.

## callId idempotency - runtime-probed

The cache key is `content:<callId>:<canonicalHash({name, args, phase, day, yearIndex})>` or `native:<roundsUsed>:<digest>` (`dispatcher.ts:922-940`).

Probe with `callId: 'reuse-1'`:

| call | result |
|---|---|
| `get_finance` | `OK`, one round charged |
| `get_water_status` with the same callId | `VALIDATION_ERROR`, reason `CALL_ID_CONFLICT`, with `originalFingerprint` and `newFingerprint`; nothing ran; **no round charged** |
| `get_finance` again | `OK`, served from cache, **no round charged** |

So a reused id with changed arguments cannot replay a stale result and cannot double-post, and the per-callId fingerprint map is cleared at phase close.

`rememberRawCallId` stores every guard rejection under `raw-call-id:<callId>` (`dispatcher.ts:909-918`, called from 15+ rejection branches), but nothing ever reads those keys - the real idempotency reads use the content/native key (`dispatcher.ts:950-951, 1039-1040`). Reported as D7-3.

## Batches - runtime-probed

`invokeBatch` (`dispatcher.ts:1766+`) validates the batch shape first, then applies each call independently and in order.

Probe:

```
invokeBatch([
  { name: 'update_memory', args: { section: 'notes', value: 'batch-probe-wrote-this' } },
  { name: 'get_zone_detail', args: { zoneId: 'Z-99' } },   // rejected (phase lock from the strike probe)
])
=> [OK with memory payload, LIMIT_REACHED]
memory afterwards: "batch-probe-wrote-this"
```

The first call's effect survived the second call's rejection: there is **no batch-level rollback**. This now matches `lat.md/tools.md` ("atomicity without a batch-level rollback") and `lat.md/runner-internals.md` (`restoreSessionMutable` exists but is unused by the dispatcher), so the previous report's doc-mismatch finding is resolved.

Other batch guards (runtime-probed):

- `end_phase` not last -> one `PHASE_ADVANCEMENT_NOT_FINAL` rejection for the batch (`index: 0, name: 'end_phase'`).
- Certification exams mixed with other calls are rejected as isolated-call violations (source-verified, `dispatcher.ts:1756-1798`).
- One round is charged per batch containing at least one uncached call, unless the batch advanced the phase (`dispatcher.ts:1823-1834`).
- There is no per-round call-count cap inside `invokeBatch`; the 12-call limit belongs to the dashboard/session protocol layer (`lat.md/tools.md`).

## Sleep and end-day - parser runtime-probed, execution source-verified

`parseSleepRequest` (`phase-controller.ts:41-58`) was called directly:

| `wake_in_days` | result |
|---|---|
| 1 | `null` |
| 2 | `{ wakeInDays: 2, interrupt: 'critical' }` |
| 30 | `{ wakeInDays: 30, interrupt: 'critical' }` |
| 31 | `null` |
| 2.5 | `null` |
| `'2'` | `null` |

`MAX_END_DAY_TRANSITIONS = PHASES.length + 1 = 5` (`phase-controller.ts`).

Execution bounds (source-verified):

- `end_day` cascades one phase at a time until morning, breaks on bankruptcy (the clock freezes, so it cannot spin), and throws past five transitions (`dispatcher.ts:1480-1500`).
- `advanceSleepDays` rejects a cascade beyond `wakeInDays * MAX_END_DAY_TRANSITIONS` (`lat.md/runner-internals.md#Phase advancement module`).
- `clampSleepToHorizon` keeps a sleep inside the attempt horizon (`dispatcher.ts:859-871`), and `advance_one_day` uses the same horizon rejection (`dispatcher.ts:1456-1476`).
- Sleep advances phase by phase through the normal cascade, so every simulated phase still commits a snapshot and transcript.

A multi-day sleep was **not** executed in this re-run: each phase tick is expensive on the 1 m grid under the shared CPU load, and eight-plus ticks would exceed a bounded probe. The parser and the bounds are verified; execution is source-verified.

## Result codes - runtime-probed

`toolStatusForCode` (`registry-types.ts`) mapped:

| code | status |
|---|---|
| `OK` | `ok` |
| `QUEUED` | `queued` |
| `PARTIAL_FILL` | `partial` |
| `VALIDATION_ERROR` | `rejected` |
| `ZONE_NOT_FOUND` | `rejected` |
| `PHASE_NOT_ALLOWED` | `rejected` |
| `ROUND_BUDGET_EXHAUSTED` | `rejected` |
| `LIMIT_REACHED` | `rejected` |
| `BATCH_TOO_LARGE` | `rejected` |
| `PHASE_ADVANCEMENT_NOT_FINAL` | `rejected` |
| `WORK_WINDOW_CLOSED` | `rejected` |
| `HARNESS_ERROR` | `error` |

`requireToolResultCode` refuses unregistered handler literals at the dispatcher seam (`lat.md/tool-domains.md#Result codes`).

## Phase commits - source-verified

`advanceSessionPhase` -> engine `endPhase` -> tick, and `commitSessionPhase` persists the transcript slice and snapshot, merges checkpoint ids by `Math.max`, and trims the in-memory tail to 5,000 entries (`session-commit.ts`, `lat.md/runner-internals#Concurrency and commit helpers`). Every dispatched phase goes through this path; a store-backed replay was not executed in this re-run.

## Verdict

- idempotency: **guarded** (runtime-probed; raw-call-id writer is dead code)
- batch semantics: **guarded and now documented correctly** (runtime-probed)
- sleep/transition bounds: **guarded** (parser runtime-probed, execution source-verified)
- result codes: **guarded** (runtime-probed)
- phase commits: **guarded** (source-verified)
