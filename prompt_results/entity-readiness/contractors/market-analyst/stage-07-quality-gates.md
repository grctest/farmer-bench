# Stage 7: Service quality and gates — market analyst

**Stage verdict: Partially functional.** The accuracy/bias draw is live, but only the price topic reaches a settlement decision.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Accuracy/bias draw | `src/farmbench/engine/info-network.ts#adviceObservation:315-354` | source-verified | value pulled toward bias; noise scaled by `1-accuracy`; coarse band floors at 0.15 |
| Fidelity chain | `src/farmbench/tools/registry/info-advice.ts:430-454` | source-verified | sensor/subscription/quality/flags all tighten the read |
| Non-price advisory | `src/farmbench/engine/market-advice.ts:442-448` | source-verified | spike/shock/basis/HTA topics leave the quote unchanged |

## Complete end-to-end trace

- Noise is a seeded `uniform` draw, never caller-supplied (`info-advice.ts:465-481`).
- A poor roll degrades the reported value and widens the published band; the sale bridge caps any price effect at 100 bps.

## Findings at this stage

MA-01 applies here; no separate defect.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
