# Stage 8 — Evidence and settlement (named probe)

**Question:** does the named probe show the renamed run settling to the same canonical state, or a silently different one?

## The named probe, traced statically (not executed)

The prompt names: `bun run src/farmbench/cli.ts run --seed 1 --perturbation renamed` versus `--perturbation baseline`, then compare via `get_field_status`, `get_work_orders`, `get_observation`.

Source trace:
1. `src/farmbench/cli/commands/run.ts#enumFlag('--perturbation', ...)` (lines 61–66) validates the profile; `driver` defaults to `noop_loop` (lines 197–202).
2. `src/farmbench/cli/commands/run.ts:217–219,264–271` resolves it and stamps `perturbationProfile` as non-hashed provenance; lines 318–328 pass it to `runDispatcherNoopYears`.
3. `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears` (lines 40–110) calls only `end_phase`/`end_day` with empty args (lines 88–98). **No model output is translated**, so `translatePerturbedCall` is never invoked and the probe cannot demonstrate a call round trip.
4. `applyRunProvenanceToState` (`run-provenance.ts:130–153`) marks the profile non-enumerable, so terminal `stateHash` would be equal across the two profiles — but trivially so.

A genuine probe of this lens needs `--driver ai` (`run.ts:226–244`), which requires a live provider/model and is not authorized here, **or** a scripted dispatcher that injects the same perturbed call sequence under both profiles. See F8.

## What the read tools would show

For either profile, after the same canonical calls:
- `get_field_status` (`observability.ts#getFieldStatus`, line 495) derives from canonical field state.
- `get_work_orders` (`observe.ts:450`) derives from canonical work orders.
- `get_observation` (`observe.ts:316`) is projected by `observationWithSessionContext` (`dispatcher-transcript.ts:63–98`) with observability only.
- No `_v2` name is written to state, because the only perturbation surfaces are prompt text (`prompt.ts:673`) and provider schemas (`prompt.ts:1083`).

So the renamed run cannot settle to a "silently different" canonical state through a translation defect in current source; the risk is that **nothing detects** such a defect if one were introduced, because the evidence path is empty.

## Evidence gap

| Artifact | Status | Source |
|---|---|---|
| Production `verifyProfileParity` | missing | `production-verifiers.ts:137–155` |
| `requireProfileParity` set anywhere | never | grep across `src/`, `scripts/` |
| V12 default disposition | `profileParity=not supplied`, passes | `gates.ts:691–708` |
| Committed parity unit test | present but vacuous for mutations | `tests/unit/providers/provider-observability.test.ts:43–73` |
| `--seed 1` baseline-vs-renamed hash artifact | none | grep `scripts/`; `lat.md/validity-evidence.md` |
| CLI probe with default driver exercises translation | no | `run.ts:202`, `dispatcher-scripted.ts:88–98` |

## Fix (exact)

1. Add `scripts/` probe: at seed 1, run the same canonical call script (including at least one mutating tool) through `createSession`/`invokeBatch` twice, with `perturbation: 'baseline'` and `'renamed'`, applying the appropriate `perturbedToolName` to the injected calls for the renamed run; write `{ baselineHash, perturbedHash }` from `snapshot(run).stateHash` to a committed JSON artifact.
2. Feed that artifact into `ValidityEvidence.disclosure.profile` and implement `verifyProfileParity` in `createProductionVerifiers` (F1), with `requireProfileParity: true` on the release path.
3. Extend the parity test to cover a mutation and correctly-perturbed calls per profile (F4).
