# Stage 13: Profit, invariants and repeatability — soybean

**Stage verdict: Not verifiable.** Rotation memory is durable, but 70 bu/ac x 1150¢ profitability is not probe-measured.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Rotation memory | `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor / crop-zones.ts#legumeNCreditForCrop` | source-verified | preceding soybean returns +2% quality and 40 lb/ac N; consecutive soybean raises pathogen pressure |
| Guard paths | `src/farmbench/engine/timing-curves.ts:969 / harvest.ts / drying.ts` | source-verified | late planting, untrafficable field, broken combine, wet bin fail safely |
| No A/B probe | `docs/reference/scripted-year-baseline.json` | committed-artifact | no soybean-only profitability measurement |

## Complete end-to-end trace

- Invariants: crop/soil/storage assertions in `src/farmbench/engine/state/invariants*.ts` run through `assertStateInvariants` at `src/farmbench/engine/state/invariants.ts`; `runTick` calls it after every tick (`tick.ts:102-104`).
- No fixed-seed soybean dispatcher probe was authorized.

## Findings at this stage

SB-01 (High) plus CR-03 (Low); economics not verifiable.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
