# Stage 8: Profit, invariants and repeatability — extension bulletin

**Stage verdict: Not verifiable.** Reads repeat with a fresh 3-day clock; economic value is unmeasured.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Repeat season | `src/farmbench/tools/registry/info-advice.ts:367-376 / market-advice.ts:286-315` | source-verified | new day → new key and new D+3 signal |
| Capped value | `src/farmbench/engine/market-advice.ts:68,438-455` | source-verified | 100 bps cap |
| No A/B probe | `docs/reference/scripted-year-baseline.json` | committed-artifact | no free-source value comparison |

## Complete end-to-end trace

- No fixed-seed dispatcher comparison of NAV with/without the bulletin read was run.
- The 3-day lag is a genuine cost: advice requested on D is usable only from D+3.

## Findings at this stage

EB-01/EB-03 characterize the limits; economics not verifiable.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
