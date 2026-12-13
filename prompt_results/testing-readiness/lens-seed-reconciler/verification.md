# Verification

## What was verified

- `docs/reference/scripted-year-baseline.json` was parsed as data: keys `kind`, `schemaVersion` 2, `driver` `scripted_farm_year`, `ruleset` `standard`, `days` 365, `allFields` true, `years` 1, `seeds` `['1','2','3']`, `scenarioSeed` `'1'`.
- `attempts`: 3 entries; per-seed profit equals terminal minus opening NAV; `profitable` false for all; final hashes differ per seed.
- `lensCounterfactuals`: 120 entries, unique lens ids, all seed `"3"`, all `pass: true`, all `deltaCents > 0`, metrics 73 nav / 47 cash, 7 proxy entries, 64-hex hashes, no equal careful/control pair per lens, 62 unique arm pairs, 56 unique deltas.
- `mechanicScenarios` / `mechanicBands`: 12/12, seed `1`, NAV ratios inside 0.5-3.0, balanced ledgers, positive target flow for core scenarios, profit identity holds, 11 unique final hashes.

## Source read

- `src/farmbench/runner/scenario-library.ts:815-1018` - seed list, fallback, profitability test and its cache, selection, lens runner, publication, delta assertion.
- `src/farmbench/runner/lifecycle-drivers.ts:1640-1739` - lens arm application and driver result fields.
- `src/farmbench/runner/lifecycle-drivers-environmental.ts:19-27, 216-270, 426-460, 528-542, 745-782, 1454-1466, 1610-1680, 1920-1946` - lens registry, transform helpers, shared patches, spec lookup.
- `src/farmbench/engine/scoring.ts:1320-1385` - `scoreFarmRun`, profit as terminal minus opening, `profitable: profitCents > 0`.
- `src/farmbench/validity/counterfactual.ts:93-231, 338-402` - counterfactual comparison and the synthetic hash-derived fallback for unmeasured lens results.
- `src/farmbench/validity/evidence.ts:109-170` - `buildValidityEvidence`; lens counterfactuals are not a gate input.
- `src/farmbench/validity/gates.ts:439-470, 841-852` - `evaluateValidityGates` and `evaluateReference`.
- `scripts/reference-year.ts:19-75` - artifact generation.
- `scripts/reference-year-common.ts:7-59` - seeds and attempt computation.
- `scripts/check-reference-year.ts:26, 120-257, 332-357` - floor, attempt drift, prose sources, lens drift.
- `lat.md/validity-evidence.md:11, 15-21`, `lat.md/scoring.md:83, 87-91`, `lat.md/validity.md:7-11`, `lat.md/scripts-and-tooling.md`, `README.md`.

## What was not verified

- No lens counterfactual, scripted year, check chain, dispatcher probe or model provider was executed. **Runtime not re-probed.**
- Terminal hashes were not regenerated, so artifact-to-engine hash equality is not proven.
- The 55 environmental / 65 sales split is not recorded in the artifact and was not verified.
- `lat.md/environmental-sales-remediation.md` and `lat.md/agent-readiness.md`, named by the prompt, do not exist in the working tree; their cached copies were not read because the prompt forbids `lat.md/.cache/**`.

## Environment notes

- No EIO or unreadable path was encountered.
- `lat check` was not run: the batch rules forbid the full check chain and no `lat.md/` file was edited.
- Fixed setup for a future replay: the artifact's own seeds, current ruleset, 365-day year.

## Queries used

- JSON inspection of `docs/reference/scripted-year-baseline.json` (keys, attempts, lensCounterfactuals, mechanicScenarios, mechanicBands) with a read-only Python script.
- `lensCounterfactual|selectLensCounterfactualSeed|lensSeedProfitable|runLensCounterfactual|publishLensCounterfactual|assertLensCounterfactualDelta` over `src/farmbench/runner/` and `scripts/`.
- `LENS_COUNTERFACTUAL_SEEDS|LENS_COUNTERFACTUAL_FALLBACK_SEED|V6_PERSONA_COUNTERFACTUAL_SEED` over `src/farmbench/runner/`.
- `FERTILE|DEPLETED|soilLens|cropLens|COUNTERFACTUAL_LENSES` over `src/farmbench/runner/lifecycle-drivers-environmental.ts`.
- `profitable|scoreFarmRun` over `src/farmbench/engine/scoring.ts`.
- `lensCounterfactuals|scripted-year-baseline|readReferenceArtifact` over `src/`, `scripts/` and `lat.md/`.
- `seeds 1|cents profit|23,045` over `README.md` and `lat.md/validity-evidence.md`.

## Evidence summary

| Finding | Evidence class | Confirmed by |
| --- | --- | --- |
| F-51-1 duplicate lens arm pairs | artifact-verified + source-verified | 62 unique pairs / 120; `soilLens` at 426-440, patches at 745-760 |
| F-51-2 README prose drift | source-verified | `check-reference-year.ts:240-257` vs `README.md` |
| F-51-3 non-self-contained lens evidence | source-verified | `scenario-library.ts:962-1018`, `:930` |
| F-51-4 cached rejected promise | source-verified | `scenario-library.ts:852-861` |
| F-51-5 fallback undisclosed | source-verified + artifact-verified | `scenario-library.ts:863-868`; lens entries all seed 3 |
| F-51-6 zero harvested crop lots | artifact-verified + prose | `attempts[].harvestedCropLots`; `validity-evidence.md:11` |
| F-51-7 duplicate mechanic scenario | artifact-verified | shared `finalHash`/profit/flow |
