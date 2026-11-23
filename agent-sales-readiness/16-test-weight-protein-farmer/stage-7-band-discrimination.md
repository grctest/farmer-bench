# Stage 7 — Band discrimination

The fixed-seed test the persona wants is an A/B comparison of a low-protein and a high-protein lot with a real price gap. The code delivers a real gap: `barleyProteinPctFromNitrogen` maps N rate/timing to 7–16%, `maltingBarleyQuality` accepts only 9–12.5%, and the in-spec vs feed value factors (≈1.08 vs 0.65–0.8) plus a +150¢/−40¢ contract spread cannot settle at the same cash. The runtime comparison could not be executed here: the seed-1 scripted driver crashes (F-09), so this stage is source-verified and artifact-backed rather than probe-confirmed.

## What works

- **A real accept/reject band exists.** `maltingBarleyQuality` rejects protein <9 or >12.5, moisture >13.5, germination <95 or quality <0.75 (`crop-quality.ts:687-694`); accepted `valueFactor` is up to 1.08, failed is 0.65–0.8 (`:698-700`). [[lat.md/crops#Crop quality and rotation memory]]
- **N rate moves protein across the band.** With default soil supply 20 lb/ac, `barleyProteinPctFromNitrogen` yields ≈8.62% at 0 lb N (below band), 9.5% at 40 lb, 10.82% at 100 lb (all in band), and ≈13.0% at 200 lb (above band) using `9.5 + (supply + rate·uplift − 60)·0.022` (`crop-nutrients.ts:113-123`); top-dress ×1.6 / side-dress ×1.2 shift the crossing (`:114-120`). Unit tests assert restrained vs excess and timing effects (`tests/unit/engine/nutrient-credits-quality.test.ts:268-302`).
- **The band reaches price in two independent ways:** the lot book value multiplier (`crop-completion.ts:1071,1102-1104`) and the specialty contract's `contractPrice = price + 150¢` vs `feedPrice = price − 40¢` (`markets-specialty.ts:905-916`; `specialty-contracts.ts:329-332`). Grade discounts also separate `malting` (0) from `feed` (0.12) (`market-sale-paths.ts:22-37`). [[lat.md/enterprise-economics#Chains and sale paths]]
- The published reference artifact shows three distinct seed outcomes with one harvested lot each, so quality/settlement math is exercised across seeds (`docs/reference/scripted-year-baseline.json:14-44`). [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- **No probe confirmation.** `bun run farmbench run --driver scripted_farm_year --seed 1` crashed with `Canonical JSON does not allow values of type undefined` (exit 1) in this session, so no low-vs-high-protein cash delta was observed at runtime (F-09). The no-op `--seed 1` run succeeded but exercises no crop lifecycle (`README.md:5-7`).
- **The gap is binary, not graded.** Every accepted protein 9–12.5% saturates at the 1.08 `valueFactor` (the clamp at `crop-quality.ts:699` binds for all in-band values); only in-band vs feed differs, so a "high-protein vs low-protein *within* the band" comparison would show no price difference.
- **Test-weight discrimination is absent under `standard`.** Both low- and high-test-weight lots get the synthetic `54 + 6·cumulativeQuality` proxy (`crop-completion.ts:1100`) and a null lot `testWeight` (`:1077-1104`), so a fixed-seed A/B on test weight alone cannot differ (stage 4). [[lat.md/architecture#Rulesets and comparability]]

## How to fix

- Restore the scripted driver so the fixed-seed quality year runs, then add a driver/scenario that harvests two barley lots with contrasting N programs and asserts `malting` cash > `feed` cash on seed 1 (publish the delta in a reference artifact).
- Make the accepted value factor smooth in protein (remove the saturation at `crop-quality.ts:699`) if within-band discrimination is part of the intended edge.
- Implement the standard-path test-weight curve from stage 4 so a low-vs-high test-weight A/B becomes possible outside `realism_v1`.

## Evidence

Source-verified: `crop-nutrients.ts:105-123`; `crop-quality.ts:665-703`; `crop-completion.ts:1067-1104`; `markets-specialty.ts:821-948`; `specialty-contracts.ts:312-333`; `market-sale-paths.ts:22-37`; `docs/reference/scripted-year-baseline.json:14-44`; `tests/unit/engine/nutrient-credits-quality.test.ts:268-302`. Probe outcome recorded verbatim in F-09 / folder README.
