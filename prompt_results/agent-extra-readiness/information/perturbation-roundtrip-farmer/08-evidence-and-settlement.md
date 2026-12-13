# Stage 8 — Evidence and settlement

Does the named probe show the renamed run settling to the same canonical state, or a
silently different one?

## The named probe

`bun run src/farmbench/cli.ts run --seed 1 --perturbation renamed` versus
`--perturbation baseline`, then compare `get_field_status`, `get_work_orders`,
`get_observation`.

Source-traced outcome:

- The `run` command's default driver is `noop_loop` (`cli/commands/run.ts:190`); it calls
  `runDispatcherNoopYears(seed, years, {observability, perturbation, executionPath})`
  (`run.ts:299-307`). That function records the labels as out-of-band provenance
  (`runner/dispatcher-scripted.ts:64-89`) but never passes the perturbation to the session
  (`dispatcher-scripted.ts:91-96`) and only invokes `end_phase`/`end_day`. No call is
  translated, and the three named inspection tools are never invoked.
- With `--driver scripted_farm_year`, `--perturbation` is not forwarded at all
  (`run.ts:292-297`).

So the probe cannot show either outcome for translation: it shows that the label does not
change the canonical hash (good for the freeze half), not that a renamed call mutates the
same state (the round-trip half). A "difference" observed by an operator would come from
the printed `perturbationProfile` label or from a caller that stamps the profile into
hashed `runConfig`, not from a translated call.

## Evidence that exists

- Pure-function unit test: `applyPromptPerturbation` renames the available-tools line and
  `translatePerturbedCall` restores `plant_field_v2` → `plant_field` with args intact
  (`tests/unit/runner/agent-surface.test.ts:216-245`).
- Out-of-band provenance keeps canonical hashes stable for identical seed/actions
  (`runner/run-provenance.ts:137-154`).

## Evidence that is missing

- A dispatcher probe that executes a translated alias call and compares state with the
  baseline call.
- A V12 profile-parity verifier and producer (06-verifier.md).
- A test that a perturbed tool name never appears in state, alerts, or tool payloads
  (currently true by construction but untested).

**Runtime not re-probed.**
