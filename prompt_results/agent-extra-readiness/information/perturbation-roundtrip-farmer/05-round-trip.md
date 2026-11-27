# Stage 5 — Round trip

At `--seed 1`, do baseline and `renamed` produce identical state transitions?

## What works

- Structurally, yes for `renamed`: prompt names and schema names both get `_v2` (`perturbation.ts:213-216`, `prompt.ts:748`); every raw call is stripped back to canonical before dispatch (`session.ts:828-830`); and no perturbation helper accepts `FarmState`. **[source-verified]**
- The CLI binds `--perturbation` to a closed set (`src/farmbench/cli/commands/run.ts:48-51`, validated values include `baseline`/`renamed`) and resolves it into run settings (`run.ts:201,250,257`). **[source-verified]**

## What is broken / missing

- The `run` CLI's default driver is noop and the scripted driver makes provider-free tool calls directly; none route through `runProviderDay`, so `--perturbation renamed` has no effect on those runs. A `--seed 1` CLI comparison is therefore trivially identical, not evidence of translation. **[source-verified]**
- No runtime comparison was executed. **[environment-verified]**

## Fix

Add a `--driver scripted_perturbed --seed 1 --perturbation renamed|baseline` path that injects perturbed names into the scripted calls before `invokeBatch`, then asserts equal canonical hashes.
