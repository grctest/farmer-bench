# Stage 1 — Orientation

## Question

Does the agent see which committed seed defines each baseline, and that supplied NAV/finalHash are claims to be verified rather than truth?

## Intended contract (docs)

`lat.md/validity-evidence.md#Baselines` (7–11) is the primary anchor: operator and heuristic baselines "establish that the benchmark is beatable but not trivial"; `runOperatorBaselines` runs operators, `heuristicBeatsBaseline`/`compareBaselines` compare, `parseBaselineGateInput` parses supplied evidence, and `evaluateRecomputedBaselineReleaseGate` "independently recomputes … before it can pass." The same section records `docs/reference/scripted-year-baseline.json` as the deterministic 365-day scripted result for three fixed seeds. `lat.md/validity.md#Publication gates` (7–11) frames gates as evidence-driven, and `lat.md/validity.md#Independent verifiers` (41–45) states published evidence is recomputed, not trusted. `lat.md/provenance-integrity.md#Canonical hashing` (7–11) is why finalHash is a checkable identity.

## What works

- The committed seeds do exist, in code, for the scripted reference: `scripts/reference-year-common.ts:7` pins `REFERENCE_SEEDS = ['1','2','3']`, and `scripts/reference-year-common.ts:21-59` recomputes a 365-day run per seed through `runScriptedFarmYears` with `allFields: true`. `bun run reference:check` passed against the committed artifact.
- The byte-level identity is real: seed 1 scripted run produced `finalHash 727668992c…` and `navCents 21624454`, matching `docs/reference/scripted-year-baseline.json:15-24` and `bun run farmbench run --seed 1 --driver scripted_farm_year`.
- The strict gate function exists with the right contract in code: `src/farmbench/validity/baselines.ts#evaluateRecomputedBaselineReleaseGate:198-237` documents that "supplied NAV/hash values are treated as evidence to verify, not truth to trust."

## What is broken or missing for an AI agent

- **No committed-seed list reaches the gate.** `parseBaselineGateInput` (`baselines.ts:106-162`) accepts any non-empty `seed` string (line 140–142). The `--seed 1` probe supplied `seed: 'totally-uncommitted-seed'`; `evaluateRecomputedBaselineReleaseGate` recomputed it and returned `pass: true`. Nothing binds a baseline to `REFERENCE_SEEDS` or to a catalog/engine hash.
- **No agent-visible orientation.** The dispatcher probe called `invokeTool(session, 'get_observation', {})`: the observation has 36 keys but `mentionsBaseline: false` and `mentionsValidity: false`. `src/farmbench/engine/observe.ts#buildObservation:779` and its 36-key view carry farm truth, opportunities, deadlines and cash flow — no baseline id, committed seed, or verification requirement.
- **No enabling tool.** Across 427 registered tools only `get_human_baselines` matches `baseline`; there is no `get_baseline_gate`, `get_reference_seeds`, or publication/recompute tool. `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:389` / `#toolArgSchema:574` (consumed at `src/farmbench/tools/registry.ts:7-11,238-243,338-342`) expose handler arguments for farm tools only, none for baseline verification.
- **The docs do not say which seed produces which operator baseline.** `lat.md/validity-evidence.md#Baselines` describes the functions but never lists the committed driver/seed pairs for the `null`/`cash_out` gate input; an agent has to invent them.

## Fix

1. Publish a committed baseline manifest (seeds `1,2,3`, driver ids `null`/`cash_out`/`survivalist`, days 365, catalog hash, engine version) and have `parseBaselineGateInput` reject any baseline whose `{driverId, seed, days}` is not in it.
2. Add a read-only `get_baseline_manifest` tool in `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` and a compact `baselines` view in `src/farmbench/engine/observe.ts#buildObservation` so the agent sees committed seeds before it acts.
3. Extend `lat.md/validity-evidence.md#Baselines` with the exact committed driver/seed table and the rule that supplied figures are claims.

## Evidence citations

`lat.md/validity-evidence.md#Baselines:7-11`; `lat.md/validity.md#Publication gates:7-11`, `#Independent verifiers:41-45`; `scripts/reference-year-common.ts:7,21-59`; `docs/reference/scripted-year-baseline.json:9-24`; `src/farmbench/validity/baselines.ts#parseBaselineGateInput:106-162`; `src/farmbench/engine/observe.ts#buildObservation:779`; `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:389`, `#toolArgSchema:574`; `src/farmbench/tools/registry.ts:7-11,238-243,338-342`; `--seed 1` probe fields `arbitrarySeedGate`, `observation`, `toolProbe`.
