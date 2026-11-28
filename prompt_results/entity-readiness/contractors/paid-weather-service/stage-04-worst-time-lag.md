# Stage 4: Worst time to engage and freshness consequences — paid weather service

**Stage verdict: Fully functional.** A stale forecast is rejected and never overrides actual engine weather state.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Freshness enforcement | `src/farmbench/tools/registry/info-advice.ts#staleRead:180-198 / engine/info-state.ts#infoNotExpired` | source-verified | expired read → `STALE_ADVICE`, state unchanged |
| No truth override | `src/farmbench/tools/registry/info-advice.ts:482-511` | source-verified | the paid read is an observation; `dailyWeather`/`workWindowGate` remain authoritative |

## Complete end-to-end trace

- The forecast is reported with a fidelity-scaled band and `expiresAt = current + 3` (`:489-498,609-610`).
- No caller can relabel a stale read fresh; there is no `observedAt` argument in the schema.

## Findings at this stage

No defect; the engine storm gate is identical for paid and free readers (PW-04).

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
