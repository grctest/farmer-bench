# Stage 11: Standing and reputation — paid weather service

**Stage verdict: Fully functional.** Subscribing is standing-neutral and the free sources carry no paid-service reputation bonus.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| No standing effect | `src/farmbench/tools/registry/info-advice.ts:239,557-581` | source-verified | no reputation write in handler |
| No free bonus | `src/farmbench/engine/info-subscriptions.ts#adviceSubscriptionMultiplier:245-280` | source-verified | fidelity granted only to subscriptions covering the exact source id |

## Complete end-to-end trace

- An unmatched source keeps multiplier 1; an uncovered kind gets no `advisory` default (`info-subscriptions.ts:251-257`).

## Findings at this stage

No defect.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
