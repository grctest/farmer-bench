# Step 2 — Classification

Distinguishes a documented capability from a concrete link to analysis scaffolding.

## Legitimate concepts to keep

- `lat.md/agent-readiness.md` and `lat.md/testing-readiness.md` describe *why* readiness analysis exists and how a scenario audit is structured. The concept "agent readiness" is part of the project's design intent and stays.
- `src/farmbench/core/rng.ts#RNG_STREAMS` `'scenario'`, `src/farmbench/engine/scenario.ts`, and `src/farmbench/engine/state/opening-scenarios.ts` are gameplay features.
- `lat.md/design-decisions.md# Evidence over claims` and `lat.md/validity/**` describe verification philosophy, not audit folders.

## Concrete coupling to remove or reword

1. **Runtime comment** — `src/farmbench/runner/lifecycle-drivers-environmental.ts:1458-1462`: `FLOWER_SALES_LENSES` says ids "must match the numeric prefixes in sales-prompts/59-65". The numeric ids `59-florist-direct-bunch-farmer` etc. are published counterfactual lens ids in runtime code; the *source of the naming convention* is an audit folder. Reword to describe the counterfactual-lens contract without naming the prompt folder.
2. **Tooling constant** — `scripts/check-file-length.ts# AUDIT_OUTPUT_PREFIXES`: seven literal output folder prefixes are compiled into a shippable gate. Worse, the list omits the `prompt_results/` root, so the gate scans audit artifacts under `prompt_results/agent-extra-readiness/...` as source (see step 5 evidence).
3. **Docs paths** — `lat.md/agent-readiness.md`, `lat.md/testing-readiness.md`, `lat.md/flowers.md` embed literal prompt/output folder paths. Keep the concept; replace folder paths with "the agent-readiness scenario set" / "the published counterfactual lens ids".

## Severity shape

The runtime comment (1) is low — it is documentation in source, not behavior. The gate constant (2) is medium because it both couples tooling to audit layout and fails to exclude the actual output root. Doc paths (3) are low but numerous.
