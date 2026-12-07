# Stage 07 — Growth and monitoring (barley)

**Stage question:** Do the phenology functions advance a barley stand to 1,100 GDD at a 4 °C base, gate daily quality, and publish population/stage/heading/water/N stress and a **projected grain protein** (the malting gate) in `get_field_status`?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | ✔ | source-verified | `get_field_status` registered. |
| Reachable | ✔ | source-verified | Stand status available. |
| Executed | ✔ | source-verified | Tick advances stands. |
| Effective | ◐ | source-verified | Protein projection exists in observability; exact field unverified. |
| Observable & recoverable | ◐ | source-verified | Stress/stage published; protein projection not barley-probed. |
| Settled & durable | ✔ | source-verified | Stand persists. |
| Repeatable & economical | ? | not re-probed | No runtime. |

## Trace

`runTick` → `advanceCropStandTick` (`phenology.ts:616`) → `effectiveGddForDay` (`:1064`) → `stageForStandGdd` (`:588`) → `dailyQualityProduct` (`:740`) → stand → `get_field_status` (observability ~460, protein projection around ~700).

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Stand creation | `src/farmbench/engine/phenology.ts:374` | source-verified | Present |
| Stage authority | `src/farmbench/engine/phenology.ts:588` `stageForStandGdd` | source-verified | Present |
| Solar modifier | `src/farmbench/engine/phenology.ts:1103` `solarGddModifier` | source-verified | Present |
| Quality gated | `src/farmbench/engine/phenology.ts:740` `dailyQualityProduct` | source-verified | Present |
| Protein projection | `src/farmbench/tools/registry/observability.ts:707-713` (`field.proteinInputs?.proteinPct`) | source-verified | Present |
| Malting N guidance tool | `src/farmbench/tools/registry/observability.ts` `get_malting_n_guidance` (~2090) | source-verified | Present |

## Source-verified specifics

- The malting gate is protein, so a missing projection would be material. `get_field_status` reads `field.proteinInputs?.proteinPct` and falls back to `barleyProteinPctFromNitrogen` (`observability.ts:707-713`), so a projection exists when proteinInputs exist.
- `get_malting_n_guidance` publishes the 9–12.5% band and the guidance around it (`observability.ts` ~2124-2170).

## Gaps

- When `proteinInputs` is undefined (no N pass), the projection falls back to rate 0 and may display a low protein even though soil N is high (see B-03).
- No barley-specific proof that heading date is published; `predictedFloweringDayFor` is shared.
