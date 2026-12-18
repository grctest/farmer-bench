# 03 — Diagnostic truth and downstream cost

Grounding: `lat.md/livestock-systems.md#Disease and health`,
`lat.md/livestock-systems.md#Preventive herd health`,
`lat.md/tool-catalog.md#Field and animals`.

## Diagnostic truth

`run_herd_diagnostic` returns, for a vaccination, both `vaccineEfficacy` and
`vaccineEffective` in its result data (`herd-health-programme.ts:344-345, 401-409`). The
probe after 10 excursions returned `vaccineEfficacy: 0`, `vaccineEffective: false`. That part
is truthful and state-derived.

What is not truthful:

- The persisted task `result` is the independent 85% draw, not the cold-chain outcome. The
  probe persisted `result: 1` alongside `vaccineEffective: false` (finding CC-2).
- `get_herd_health_status` (`src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries`,
  146-163) publishes only `tasks`, `due` and a farm-wide `coveragePct`. It does not publish the
  fridge state, efficacy or whether the last vaccination was effective.
- `coveragePct` comes from `healthProgrammeCoverage`
  (`herd-health-programme.ts:486-497`), which returns **100 for an empty programme** and is
  farm-wide, while the disease path uses the per-herd `programmeCoveragePct`
  (`livestock-disease.ts:167-180`), which returns `null` for an empty programme. A readout of
  100 is therefore a free coverage claim (finding CC-3).

## Downstream disease path

`advanceHerdDisease` (`src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`, 188-358):

```
annualRisk = 0.02 * housingRisk * (0.5 + density)
           * (1 - vaccinationCoverage)
           * programmeMultiplier
           * max(1, introductionMultiplier)
```

- `vaccinationCoverage` counts live, unexpired vaccination records
  (`vaccinationCoverageFor`, 97-123). A failed dose contributes nothing here.
- `programmeMultiplier = healthCoverageRiskFactor(coveragePct)` = `1 - coverage/2`
  (`livestock-health.ts:252-256`). A completed - even failed - vaccinate task gives
  `coveragePct = 100` and therefore a 0.5 multiplier.
- The live call site (`src/farmbench/engine/livestock-tick.ts`, 1139-1169) passes neither
  `coveragePct` nor `vaccineEfficacy`; the fridge number reaches the disease model only through
  the efficacy stored on successful vaccination records.

So an unprotected herd does take the disease hit, but at half the base hazard for a year
because the failed dose marked the programme complete. Observable loss on infection:
`HERD_PREVALENCE` and `HERD_ATTRITION` notices, health/condition decline and mortality
settlement through the herd tick.

## Runtime probe (seed 1)

The 11-day probe did not produce an infection, so the actual disease loss is runtime not
re-probed. The coverage multiplier is source-verified, and the persisted task state
(`complete`, `result 1`, `coveragePct 100`) was observed at runtime.

## Assessment

Item 3 (diagnostic truth) is partially met: the live tool result reports the degraded
coverage, but the persisted readouts do not. Item 5 (downstream cost) is partially met: the
record-based coverage is correctly lost, while the programme-based half-risk reduction
survives the failed dose.
