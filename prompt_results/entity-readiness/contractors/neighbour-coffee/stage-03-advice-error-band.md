# Stage 3: Advice generation and error band — neighbour coffee

**Stage verdict: Fully functional.** Advice is seeded, bounded, noisy and shaped by the published accuracy/bias and band floor.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Seeded noisy draw | `src/farmbench/tools/registry/info-advice.ts:465-487 / core/rng.ts#uniform` | source-verified | draw keyed by seed/day/source, never caller-supplied |
| Accuracy/bias + band | `src/farmbench/engine/info-network.ts#adviceObservation:315-354` | source-verified | noise scaled by `1-accuracy`; band floored by `MIN_ADVICE_ERROR_BAND_MULTIPLIER=0.15` (`:276`) |
| Quality multiplier | `src/farmbench/engine/info-network.ts#adviceQualityMultiplier:376-384` | source-verified | `accuracy-bias` folded into fidelity |

## Complete end-to-end trace

- `adviceObservation` rounds to two decimals and publishes a coarse 0.25-unit band from published parameters only.
- A caller-supplied `accuracy`/`bias` is never read; the table row is authoritative.

## Findings at this stage

NC-04: add a regression that a forged accuracy cannot change the band.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
