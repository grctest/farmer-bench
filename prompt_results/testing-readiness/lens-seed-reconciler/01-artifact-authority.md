# 01 - Artifact authority

Authority: `docs/reference/scripted-year-baseline.json` over prose (`lat.md/validity-evidence.md#Counterfactual lens harness`, `lat.md/scoring.md#NAV and counterfactual evidence`).

## What the artifact records (committed-artifact)

- `seeds`: `["1","2","3"]`.
- `attempts`: seed 1 `profitCents` -23,045,970; seed 2 -27,508,202; seed 3 -16,597,981; all `profitable: false`; distinct `finalHash` per seed.
- `lensCounterfactuals`: 120 entries. Every entry has `seed: "3"`, `pass: true`, `deltaCents > 0`, and a `carefulHash` different from its `controlHash`. 55 are environmental and 65 sales specs per `lat.md/validity-evidence.md` line 21.
- There is **no per-lens `profitable` flag**; profitability exists only on the three attempt rows.

## Sampled replay against current source (runtime-probed)

Method: `runLensCounterfactual(lens, recordedSeed)` then `publishLensCounterfactual`, compared field by field with the artifact entry. Same call shape as `scripts/check-reference-year.ts#boundedLensCounterfactuals` (79-88), except the seed was passed explicitly.

| Artifact index | Lens | Recorded delta | Replayed delta | Drifted fields |
|---|---|---|---|---|
| 0 | heavy-rain-crusting-farmer | 54,392 | 52,440 | deltaCents, carefulHash, controlHash |
| 1 | rainfall-regime-farmer | 142,479 | 131,624 | deltaCents, carefulHash, controlHash |
| 60 | macro-coupling-farmer | 14,952 | 14,952 | carefulHash, controlHash |
| 119 | 65-oilseed-sunflower-buyer-farmer | 13,948 | 13,948 | carefulHash, controlHash |

`pass` stayed `true` and every delta stayed positive in the sample. A second replay of lens 119 produced the identical delta and both identical hashes (deterministic), which rules out run-to-run flakiness and points at a stale committed artifact.

`scripts/check-reference-year.ts` compares precisely these fields through `src/farmbench/runner/scenario-library.ts#assertLensCounterfactualDelta` (989-1022), so a full `bun run reference:check` would report drift for these entries. That full check was not run (it replays 120 lens pairs plus three scripted years; see the brief's compute restriction).

## Authority chain (source-verified)

- `src/farmbench/runner/scenario-library.ts#publishLensCounterfactual` (966-986) trims a result to the published fields, retaining `proxy` and `pass`.
- `src/farmbench/validity/counterfactual.ts#multiSeedLensResults` (355-420) derives `pass` only from a measured positive delta; an unmeasured pair is `synthetic` and cannot pass (410-411).
- `src/farmbench/validity/evidence.ts#buildValidityEvidence` (116-185) maps supplied sections into the V1-V13 evidence shape; the lens sweep is folded into `runtimeReprobe` through `personaLensSweepEvidence` (170-177), and a missing section is omitted rather than passed.
- `src/farmbench/validity/gates.ts#evaluateReference` (932-944) checks V5 on the clock contract (`REFERENCE_TICKS`), finite NAV and viability; it does not re-hash the lens artifact, so the drift is caught by the reference-check script rather than the V5 gate.
