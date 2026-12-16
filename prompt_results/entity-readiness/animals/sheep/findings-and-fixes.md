# Findings and fixes - sheep

## SH-02 - RESOLVED: sheep/cattle-mineral copper risk alert

- Evidence: the ration table itself forbids `mineral-mix` for sheep (`SPECIES_RATIONS.sheep.forbidden`) and `copperSpeciesTolerance` restricts poisoning to sheep; a pre-feed alert exists in `src/farmbench/engine/observe-alerts.ts` (source-verified symbol; alert text not re-probed). Do not re-report as open.

## SH-04 - No pre-purchase worst-siting disclosure (Medium, open)

- Evidence: housing/pasture capacity is enforced, but heat exposure, wet lying area and flystrike risk are not summarised before purchase (source-verified gap on the purchase path read).
- Fix: `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` - add a `sitingBrief` (THI band, paddock rest state, shelter availability).
- Regression: positive - a heat-exposed overcrowded siting warns before cash moves; negative - a well-rested shaded paddock shows no warning.

## SH-08 - Lifespan culling advice is advisory (Low)

- Evidence: lifespan 2,190 days in `SPECIES_GROWTH_CURVES.sheep`; `cullClassForHerd` uses condition/health/disease, not age alone (source-verified).
- Fix: document the age band on `get_herd_status` rather than implying an age cull.

## SH-09 - Copper toxicity settlement not re-probed (Medium)

- Evidence: constants are live (`COPPER_TOXIC_MG_PER_HEAD` 50, withdrawal 28 days, vet 5,000 + 750/head). Mortality band and ledger legs are documented but unexecuted.
- Fix: add a unit test in `tests/unit/engine/livestock-copper-toxicity.test.ts` feeding cattle mineral to sheep and asserting toxicity stamp, vet debit, withdrawal and mortality band once.
- Regression: positive - the event fires exactly once; negative - sheep mineral produces no event.
