# Verification

How this audit was produced, what was checked, and what was not.

## Scope and setup

- Prompt: `prompts/extra-prompts/operations/02-night-mutation-gate-farmer.md`.
- Target: `prompt_results/agent-extra-readiness/operations/night-mutation-gate-farmer/`.
- Persona walk declared with seed `1`, ruleset `realism_v1`, standard diversified opening, 365-day horizon; the walk deliberately calls mutating, reading, dry-run and phase-advance tools at Night and probes aliases and batches.

## Method

- Read the permitted design docs (all non-test `lat.md` docs plus `README.md`), with emphasis on `lat.md/simulation.md#Phase clock` and `lat.md/tool-domains.md#Dry run`.
- Traced the gate through its single choke point and every entry path: `runner/dispatcher.ts#invokeToolCore`, `#invokeTool`, `#invokeBatch`, `#invokeDirectTool`; `tools/dry-run.ts#invokeDryRun`/`#withDryRun`; `tools/registry.ts#findTool`/`#ENV_ALIAS_TOOLS`/`#availableToolsForState`/`#exportToolSchemas`/`#toolAcceptsDryRun`; `tools/registry-types.ts#isReadOnlyTool`/`#isToolAvailableInPhase`; `runner/tool-validation.ts`; `providers/session.ts#runProviderDay`; `providers/prompt.ts#buildDayPrompt`/`#providerToolsForSession`; `runner/phase-advance.ts`; `runner/phase-controller.ts`; `runner/session-snapshot.ts`; `runner/dispatcher-transcript.ts`; `engine/observe.ts`; `engine/clock.ts`; `engine/facade.ts`; `engine/state/invariants.ts`.
- Static scans (source-only) over `tools/registry/**/*.ts`: every `get_*` tool chunk was checked for a returned state that is not the input state (none found), and every `readOnly: true` tool chunk was checked the same way (none found). `get_advice` is the only paid `get_` read and declares `readOnly: false`.
- Read the relevant tests as evidence of intent (not executed): `tests/unit/agent-readiness-wave-h.test.ts`, `tests/unit/runner/dry-run-safety.test.ts`, `tests/unit/runner/dispatcher-tool-matrix.test.ts`, `tests/unit/tool-schema-parity.test.ts`.

## What was NOT done (and why)

- **No runtime probes** (no dispatcher probe, no app run, no live model provider) per the batch rules; behavior is source-derived and marked not re-probed.
- **No test suite or check chain** was run.
- **No edits** to source, tests, catalogs, configuration or `lat.md/`; only this target folder was written.

## Environment

- The workspace mount was fully readable; no EIO errors were encountered on any path used here.

## Confirmation summary

| Guarantee | Status |
| --- | --- |
| Night gate applied in `invokeToolCore` for every tool | Verified in source |
| Reads return state at Night | Verified in source |
| `invokeDryRun` side-effect free | Verified in source |
| Dry runs survive Night | **Failed** - `FB-02-01` (pinned by wave-h test) |
| `end_phase` advances out of Night | Verified in source |
| Mutations refused with a clear code | Verified in source (`PHASE_NOT_ALLOWED` + reason) |
| Alias bypass | None found (`FB-02-04` notes aliases are unreachable) |
| Batch bypass | None found; batch rollback verified in source |
| Night tool list equals callable set | **Mismatch** - `FB-02-02` |
| Night guidance visible in Night | **Missing** - `FB-02-03` |
| Gate evidenced by a standard year | **Not exercised** - `FB-02-05` |

## Limits

Source reading cannot prove runtime behavior. The batch rollback and the gate ordering were derived from `invokeBatch`, `invokeToolCore` and `session-snapshot`; a forced-Night dispatcher probe would be the next step if the batch rules allowed one. The `get_*`/`readOnly` classification scan is heuristic (it inspects returned `state` expressions), so a handler that mutates through a helper without returning a changed state object would not be caught - though such a mutation would also not settle farm state.
