# Stage 8: Profit, invariants and repeatability — neighbour coffee

**Stage verdict: Not verifiable.** Reads repeat with fresh lag and persistence, but the value of a noisy free read is unmeasured.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Repeat season | `src/farmbench/tools/registry/info-advice.ts:367-376 / market-advice.ts:286-315` | source-verified | new day → new key, new lag, new signal |
| Capped value | `src/farmbench/engine/market-advice.ts:68,438-455` | source-verified | free price signal also capped at 100 bps |
| No A/B probe | `docs/reference/scripted-year-baseline.json` | committed-artifact | dated baseline; no free-vs-paid NAB comparison |

## Complete end-to-end trace

- Owner-hours are charged each read; no fixed-seed comparison of NAV with/without the free signal was run.
- A second season resolves fresh signals through the same Night path.

## Findings at this stage

NC-01/NC-03 characterize the limits; economics not verifiable.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
