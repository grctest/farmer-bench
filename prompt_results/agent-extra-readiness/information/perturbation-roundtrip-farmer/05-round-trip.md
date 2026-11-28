# Stage 5 — Round trip

**Question:** at `--seed 1`, do baseline and `renamed` produce identical state transitions?

## What works

- In source, the `renamed` profile only changes advertised names/labels and translates them back to canonical names and args before dispatch, so state transitions should be identical. `perturbation.ts` touches only strings. **[source-verified]**

## What is broken / missing

- No baseline-vs-renamed run was executed (bun unavailable), so no canonical-hash equality is demonstrated. The suspected seam (a translated call targeting the wrong tool/field) is not observed in source, but it is also not independently verified at runtime. **[source-verified]**

## How to fix

- Add a scripted probe comparing `get_field_status`, `get_work_orders` and `get_observation` after identical actions under `--perturbation baseline` and `--perturbation renamed`, asserting equal canonical hashes.
