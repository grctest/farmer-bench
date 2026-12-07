# Findings and fixes - beef cow-calf

No runtime probe was run; all findings are source-verified or explicitly marked unverified.

| ID | Severity | One line |
|---|---|---|
| BC-F01 | Medium | Calving resets the herd `daysSinceBirth` to 0, conflating dam age with newborn age |
| BC-F03 | Medium | Same reset lets a calved cow never reach an age-based cull threshold in-year |
| BC-F06 | Medium | Pre-sale calf grade (C-F4) remains unproven at source in this session |
| BC-F02 | Low | Missed colostrum is only indirectly observable through mortality probability |
| BC-F04 | Low | Sire EPD -> calf weight/grade depth not traced |
| BC-F05 | Low | Prompt cites nonexistent `livestock.ts#createLivestockSystem` |

## BC-F01/BC-F03 - Age field conflation (Medium)

- Where: `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` returns `daysSinceBirth: 0` on calving; consumed by `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` and growth.
- Fix: separate dam age from newborn age (keep `newbornHead` for calf reads; add `newbornAgeDays`).
- Positive regression: a 2,000-day-old cow that calves still reports `age >= 400` for cull purposes while the calf's colostrum window uses the newborn clock.
- Negative regression: colostrum window still closes at 2 days.

## BC-F06 - Calf grade (Medium)

- Where: `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` (beef branch not line-verified).
- Fix if absent: persisted calf grade from weight/EPD/health consumed at sale.
- Positive regression: heavier healthy calf > light sick calf.
- Negative regression: caller grade ignored.

## BC-F02 - Colostrum observability (Low)

- Where: `src/farmbench/engine/livestock-nutrition.ts#giveColostrum`, `livestock-tick-helpers.ts#settleMortality` neonatal input.
- Fix: surface `calvesMissed` on the herd readout.
- Positive regression: missed window raises neonatal mortality input next tick.
- Negative regression: fed window leaves it at baseline.

## BC-F04 - EPD depth (Low)

- Where: `src/farmbench/engine/livestock-genetics.ts#selectionIndex`.
- Fix: none proven; trace first, then test.
- Positive regression: high weaning-weight EPD sire -> heavier weaned calf.
- Negative regression: default sire unchanged.

## BC-F05 - Stale prompt citation (Low)

- Where: prompt section 1 vs current tree.
- Fix: update the prompt to `registry-livestock-sales.ts#buyLivestock`.
