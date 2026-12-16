# Consequence audit - swine (`swine`; aliases `swine_finish`, `pig`, `hog`)

Source-first refresh of the swine consequence chain: pen density / water / ration failure ->
disease and mortality debt -> manure and compliance exposure -> condemned or downgraded pigs ->
processing refusal and persistent herd state.

## Scope

- Enterprise: catalog species `swine` (aliases are label variants only) - confinement housing,
  feeds `cattle-grain`/`soy-meal`/`fodder-roots`/`mineral-mix`, products `pork`, `piglet`,
  `manure`, purchase age 180 days, cap 100 head (0-8 sows).
- Coupled systems: pens, water, manure facilities (`facility_swine_finisher_small`,
  `_commercial`, `facility_swine_nursery_standard`), MMP compliance, processors.

## Run identity

| Field | Value |
|---|---|
| Seed | `1`; repeats `2`/`3` specified, not executed |
| Ruleset | `standard` (prompt default). Source note: `resolveRunConfig` resolves `realism_v1` |
| Opening scenario | canonical; only `H-001` layer seeded, so swine are bought |
| Observability / detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 (finishing cycle); 730 for persistent herd/carcass state |

No runtime probe was authorized.

## Evidence classes

**source-verified**, **committed-artifact**, **runtime-probed: none**, **historical**.
Advisory growth projections are not settlement authorities.

## Overall verdict

**Partially functional.** Technical support: **partial**. Economic support: **partial**.

Strengths (source-verified): a dedicated pork carcass grade from persisted weight, condition,
health and quarantine (`src/farmbench/engine/livestock-processing.ts#swineCarcassGrade`,
`#swineCarcassGradeForHerd`); the shared per-head manure handling wage is posted for swine
(`src/farmbench/engine/livestock-tick.ts`); pen manure economics and MMP deadline sweep are live
(`src/farmbench/engine/grazing.ts#manureHandlingEconomics`,
`src/farmbench/engine/compliance.ts#sweepMmpDeadlines`); sow gestation and piglet creep/cold-wet
assessments are wired (`advanceHerdGestation`, `assessCreepZone`, `assessColdWetNewborn`).

Gaps: disposal compounding is one-shot per death movement
(`src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding`); pen-cleaning overdue
is feedlot-only (`src/farmbench/engine/care.ts#penCleaningDueDays`); no swine-specific animal fire
consequence beyond the shared incident seam. No runtime finishing cycle was executed, so gate 10
is not verified.

## Coverage caveats

- No runtime evidence; seeded mortality, grades and fines are not claimed.
- Prior swine audit findings are historical leads only.
