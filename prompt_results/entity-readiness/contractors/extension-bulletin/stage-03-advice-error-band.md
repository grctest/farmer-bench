# Stage 3: Advice generation and error band — extension bulletin

**Stage verdict: Fully functional.** Seeded bounded noise uses the published 0.78/0.02 and the 0.15 band floor.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Seeded draw | `src/farmbench/tools/registry/info-advice.ts:465-487` | source-verified | seed/day/source keyed uniform draw |
| Band + floor | `src/farmbench/engine/info-network.ts#adviceObservation:315-354 / MIN_ADVICE_ERROR_BAND_MULTIPLIER:276` | source-verified | coarse 0.25-unit band, no realized error published |
| Quality | `src/farmbench/engine/info-network.ts#adviceQualityMultiplier:376-384` | source-verified | 0.78-0.02 folded into fidelity |

## Complete end-to-end trace

- The reported value is pulled toward the small 0.02 bias with noise scaled by 0.22.
- Caller accuracy cannot override the table.

## Findings at this stage

EB-04: add a forgery regression.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
