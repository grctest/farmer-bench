# Findings and fixes - sheep

No runtime probe was run; all findings are source-verified or explicitly marked unverified.

| ID | Severity | One line |
|---|---|---|
| SH-04 | Medium | No pre-purchase paddock/siting/heat disclosure |
| SH-F02 | Medium | Herd-level age/head abstractions mix ewes and lambs; no sheep invariant |
| SH-08 | Low | 2,190-day lifespan is advisory (no cull reader) |
| SH-F03 | Low | Stale `createLivestockSystem` citation |
| SH-F04 | Low | Ram EPD -> lamb weight/grade consequence not traced |

## SH-04 - Siting brief (Medium)

- Where: housing/pasture guide read paths (no dry-run found).
- Fix: add a dry-run readout of rest days, headroom, THI and strike risk for a proposed paddock.
- Positive regression: just-grazed paddock in a heatwave warns before purchase.
- Negative regression: rested paddock in moderate weather shows no warning.

## SH-F02 - Herd abstractions (Medium)

- Where: `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` reads herd `daysSinceBirth`/`head`.
- Fix: cohort-level ages when detail is enabled; invariant that cohort head sums to herd head.
- Positive regression: mixed ewe/lamb flock reports per-cohort cull classes.
- Negative regression: single-cohort flock unchanged.

## SH-08 - Lifespan advisory (Low)

- Where: `SPECIES_GROWTH_CURVES.sheep.lifespanDays` vs `cullClassForHerd`.
- Fix: document as descriptive or consume it in senescence.
- Positive regression: aged ewe gets an age-related cull reason.
- Negative regression: young lame ewe still culled on health.

## SH-F03 - Stale citation (Low)

- Where: prompt section 1.
- Fix: point to `registry-livestock-sales.ts#buyLivestock`.

## SH-F04 - EPD depth (Low)

- Where: `src/farmbench/engine/livestock-genetics.ts#selectionIndex`.
- Fix: trace first; add a test if absent.
- Positive regression: high-growth ram -> heavier lamb.
- Negative regression: default ram unchanged.
