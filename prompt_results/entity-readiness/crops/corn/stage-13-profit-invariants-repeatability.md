# Stage 13: Profit, invariants and repeatability — corn (field)

**Stage verdict: Not verifiable.** A second corn season and guard paths are mechanically supported; profitability is not probe-verified.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Repeat/persistence | `src/farmbench/engine/yield.ts#continuousCornYieldFactor:326 / crop-quality.ts#rotationPathogenPressure:1358` | source-verified | 5/10/15% repeat penalty and pathogen/weed pressure persist |
| Guard paths | `src/farmbench/engine/timing-curves.ts#finalPlantingCoverage:969 / harvest.ts / drying.ts` | source-verified | late planting, untrafficable field, broken combine and wet bin fail safely |
| No A/B probe | `docs/reference/scripted-year-baseline.json` | committed-artifact | dated baseline; no per-crop profitability measurement |

## Complete end-to-end trace

- Invariants: crop/soil/storage assertions in `src/farmbench/engine/state/invariants*.ts` run through `assertStateInvariants` at `src/farmbench/engine/state/invariants.ts`; `runTick` calls it after every tick (`tick.ts:102-104`).
- No fixed-seed corn-only dispatcher probe was authorized.

## Findings at this stage

CR-01 (High) and CR-03 (Low); economics not verifiable.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
