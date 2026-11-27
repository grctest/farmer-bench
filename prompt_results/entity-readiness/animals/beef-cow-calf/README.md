# Beef cow-calf — individual-entity audit index

Entity: `beef_cow_calf` ("Beef cow-calf"). Persona: AI agent running a fixed-seed 365-day season with one cow-calf herd.

- Verdict: **Partially functional** (technical support present; economic viability not established by a source-only audit).
- Evidence: source-verified direct reads plus pure-helper `bun -e` probes; **no dispatcher probe executed**. Classes: source-verified, runtime-probed (pure helper), not re-probed.
- Docs read: all non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`.

## Stages

| # | Stage | Doc | Summary |
|---|---|---|---|
| 1 | Identity/acquisition | [stage-1](stage-1-identity-acquisition.md) | 6–40 cap, 150,000¢/head, distinct from feedlot/dairy. |
| 2 | Housing/siting | [stage-2](stage-2-housing-siting.md) | Pasture + hay barn caps live; grazing state consumed. |
| 3 | Ration/nutrition | [stage-3](stage-3-ration-nutrition.md) | hay + mineral-mix, 12 kg/50 L, substitutions live. |
| 4 | Weather/thermal | [stage-4](stage-4-weather-thermal.md) | THI/heat intake live; breeding impact state-derived. |
| 5 | Health/biosecurity | [stage-5](stage-5-health-biosecurity.md) | treatments/withdrawal/dystocia/colostrum live. |
| 6 | Breeding/lifecycle | [stage-6](stage-6-breeding-lifecycle.md) | 450 d/BCS 2.5, 283 d gestation, 343 d interval, EPDs live. |
| 7 | Daily chores | [stage-7](stage-7-daily-chores.md) | routines/care tasks wired with capacity binding. |
| 8 | Products/grading | [stage-8](stage-8-products-grading.md) | calf 150,000¢/cull cow 140,000¢; grade from state. |
| 9 | Wean/sell/cull | [stage-9](stage-9-wean-sell-cull.md) | `open_cow` and condition gates verified. |
| 10 | Manure | [stage-10](stage-10-byproducts-manure.md) | 25 kg/head/day via tick. |
| 11 | Death/disposal | [stage-11](stage-11-death-disposal.md) | dystocia/disease removal, invariants. |
| 12 | Profit/invariants | [stage-12](stage-12-profit-invariants.md) | settlement primitives live; no 365-day probe. |

- [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).
