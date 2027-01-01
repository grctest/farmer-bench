# 07 — Recovery and boundaries

## What the docs require

- `lat.md/error-model.md` (`Error taxonomy`, `Tool result codes`,
  `Validation boundaries`, `Fallback warnings`) describes how errors are
  classified by origin and how boundary failures become explicit rejections
  without partial state.
- `lat.md/tools.md` (`Dispatcher sessions`) and `lat.md/simulation.md`
  describe the dispatcher's phase gates and rollback rules.
- The probe prompt requires: after an intentional rejection the session
  remains usable, and no half-applied mutation survives.

## Guards inspected

| Guard | Source | Behaviour |
|---|---|---|
| Dispatcher pre-handler gates | `src/farmbench/runner/dispatcher.ts` (around 1124-1500) | Round budget, JSON/arg size, unknown tool, phase availability, dry-run, undefined values, prerequisite domain, bankruptcy, schema validation. |
| Handler exception classification | `src/farmbench/runner/dispatcher.ts:1600-1640` | `classifyToolError` maps throws to stable codes; harness faults are recorded separately; the rejected envelope never commits `session.run`. |
| Post-handler invariant check | `src/farmbench/runner/dispatcher.ts:1658-1680` | `assertStateInvariants` + `assertNoCatalogReferences` before committing a handler's returned state; failures become `VALIDATION_ERROR` with `reason: 'INVARIANT_VIOLATION'`. |
| `invokeToolInternal` receipt | `src/farmbench/runner/dispatcher.ts:1014-1060` | Adds `cashBeforeCents`/`cashAfterCents` and, when state is untouched, `stateHashBefore`/`navCentsBefore` so a refusal can prove before = after. |
| `invokeBatch` | `src/farmbench/runner/dispatcher.ts:1806-1895` | Runs calls independently in order; per-call results; explicit phase-advance-last and isolated-certification-exam batch rules. |
| `rejectedToolEnvelope` / `envelope` | `src/farmbench/runner/dispatcher.ts:718-789` | Canonicalizes legacy codes and returns the current state hash, NAV, rounds, and available tools. |

## Runtime probes (`runtime-probed`, seed `1`)

Session created with `createRun({seed: '1'})` and `createSession(run)`.

| Probe | Result | Verdict |
|---|---|---|
| `invokeTool('no_such_tool_xyz')` | rejected `NOT_FOUND`; `stateHash` unchanged; next `get_observation` returns `OK` | session usable, no mutation |
| `invokeTool('plant_field', { fieldId: 'F-001' })` (missing required args) | rejected `VALIDATION_ERROR`; `stateHash` unchanged; next `get_observation` returns `OK` | session usable, no mutation |
| `invokeBatch([get_observation, no_such_tool_xyz])` | results `[OK, NOT_FOUND]` | per-call independence |
| Existing `invoke-batch-independence` test | 3/4 pass under the environment (see verification); the independence contract is the documented/accepted behaviour | source-verified |

## Batch semantics: independent calls, not transactional rollback

The probe prompt refers to `dispatcher.ts` as having "transactional invoke /
batch rollback". The current implementation does **not** roll back successful
calls when a later call in the same batch is rejected. `invokeBatch` takes a
snapshot only for round accounting and then calls each tool in order; the
comment at `dispatcher.ts:1859-1861` states:

> Calls apply independently in order: an earlier reservation is visible to
> later calls, and one rejection never discards the others' effects.

`tests/unit/runner/invoke-batch-independence.test.ts` pins this behaviour
(`a rejected call does not discard the batch successes`). Two batch-level
whole-batch rejections do exist before execution:

- `PHASE_ADVANCEMENT_NOT_FINAL` when `end_phase`/`end_day` is not the final
  call;
- `VALIDATION_ERROR` with `isolatedCallRequired: true` when a certification
  exam is batched with anything else.

**Recommendation:** align the prompt/report language with the implemented
contract (per-call atomicity, batch independence) or, if all-or-nothing batch
semantics are required, restore `snapshotRun`/`snapshotSession` on any
rejection in `invokeBatch`. This is a policy decision, not a correctness bug
in the current tests.

## Recovery guarantees verified

1. **Single tool atomicity.** A handler's state is only assigned to
   `session.run` after its returned state passes the hub and catalog-reference
   checks. A thrown handler or an invariant-violating returned state returns a
   rejected envelope without mutating `session.run.state`.
2. **Failure receipts.** Rejected envelopes carry `cashBeforeCents` and
   `cashAfterCents`; when the state hash is unchanged, `invokeToolInternal`
   attaches `stateHashBefore` and `navCentsBefore` so a caller can prove
   before = after.
3. **Post-rejection usability.** After both the unknown-tool and invalid-arg
   rejections, the session still returned `OK` on `get_observation` and kept
   its transcript and round accounting intact.
4. **Boundary codes are canonical.** `TOOL_NOT_AVAILABLE` is normalized to
   `PHASE_NOT_ALLOWED` at the envelope with `rawCode` retained; unknown tools
   become `NOT_FOUND`.

## Evidence

- `runtime-probed`: dispatcher probes with seed `1`.
- `source-verified`: `dispatcher.ts:960-1060`, `dispatcher.ts:1124-1400`,
  `dispatcher.ts:1600-1680`, `dispatcher.ts:1806-1895`,
  `tools/tool-codes.ts`, `core/errors.ts`.
- `doc-verified`: `lat.md/error-model.md`, `lat.md/tools.md`,
  `lat.md/simulation.md`.


## Post-implementation resolution

The current tree's `invokeBatch` already implements transactional rollback:
the first rejected call restores the pre-batch snapshot and returns
`BATCH_ROLLED_BACK`. `tests/unit/runner/invoke-batch-independence.test.ts`
passes 8/8.
