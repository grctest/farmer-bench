# Findings and fixes — swine herd (rerun3 re-audit 2026-11-28)

Every current finding below is **source-verified** by direct read of current `src/`; no runtime probe was executed. Severity per prompt §6. Resolved items at end.

## SW-02 — `swine_finish` alias collapses distinct nursery/sow roles (Medium)

`canonicalSpeciesId` maps `pig`, `hog`, `swine_finish`, `swine` → `swine` (`src/farmbench/tools/livestock/registry-livestock-sales.ts`, verified current). There is one `SPECIES_GROWTH_CURVES.swine` track (`livestock-growth.ts:75-86`); nursery/sow are roles, and facility variants are capacity entries, not separate acquisition species.
- **Fix:** document alias behavior explicitly, or add distinct `swine_nursery`/`swine_sow` tracks and facility-bound purchase if distinct species rows are required.
- **Positive:** `swine_finish` resolves to `swine` and its growth curve without a new catalog row.
- **Negative:** an alias purchase cannot double-count head against the 100-head cap (`HERD_CAPACITY_CAPS.swine = 100`).

## SW-03 — Catalog gestation is 114, not 115 (Low)

`animals.json` `swine.cycle='114 d gestation'` and `BREEDING_WINDOWS.sow.gestationDays=114` (`livestock-breeding.ts:40`) agree. The prompt's 115 is stale; no engine drift exists.
- **Fix:** update the brief/doc to 114.
- **Positive:** calving/farrowing eligibility at `daysBred >= 114`. **Negative:** no farrow at 113.

## SW-04 — No swine-specific manure-setback siting gate at purchase (Medium)

Buy-side checks generic housing headroom and named-facility capacity (`registry-livestock-sales.ts:1583-1611`); well/neighbour/crop setbacks live in environmental tools, not the purchase brief.
- **Fix:** add a pre-purchase siting brief for `swine` listing setback requirements and enabling tools.
- **Positive:** a proposed site beside a well surfaces an `requires` tool. **Negative:** an unconfigured site still buys safely.

## SW-05 — Piglet wean weight figure drift (Medium)

`WEAN_MIN_WEIGHT_SHARE = 0.35` (`livestock-growth.ts:239`) times the 7 kg curve wean weight gives a 2.45 kg minimum gate (`weanEligibility`, `:251-297`); 140 kg remains the 120-day market endpoint.
- **Fix:** state that 7 kg is the curve's wean weight and 2.45 kg is the minimum wean gate, or change the gate deliberately.
- **Positive:** 7 kg piglet passes. **Negative:** 2 kg piglet is refused with a specific reason.

## SW-06 — No dedicated bought-in quarantine tool with a deadline (Medium)

Only `herd.disease.quarantined` (`livestock-disease.ts`) and inventory-lot quarantine (`registry-livestock-followups.ts`) exist; there is no `quarantine_herd` action writing a bounded `quarantineUntilDay` consumed by `livestockSaleGate` for a newly bought herd independent of infection.
- **Fix:** add a `quarantine_herd` action setting a bounded deadline consumed by `livestockSaleGate`.
- **Positive:** quarantined herd cannot sell until the deadline. **Negative:** clear action is specific and non-destructive.

## SW-07 — Ventilation chore and price literals are doc drift (Low)

"Ventilation checks" is a persisted microclimate/seam, not a `CARE_TASK_SPECS` id (`care.ts`); 75¢/lb pork and 5000¢/head piglet are market/catalog-derived, not literal acceptance constants.
- **Fix:** cite the live symbols; add a ventilation chore id only if a distinct paid task is required.
- **Positive/negative:** follow the care and price paths as source-verified.

## Now-fixed / resolved (not current defects)

- **SW-01 (formerly High) — RESOLVED.** `livestock-reportable.ts` (`SWINE_REPORTABLE_PATHOGENS`, `REPORTABLE_STANDSTILL_DAYS`, `orderStandstill`, `insideStandstillRadius`), `calibrated-livestock.ts#asfSwine` (`standstillMiles:3`, `traceBackLockDays:30`), `registry-livestock-followups.ts#reportDiseaseFollowup` (public `report_disease`/`reportable_disease` action, gated to a seeded outbreak or evidence artifact), and `livestock-sale-gate.ts#livestockSaleGate` (`STANDSTILL_BLOCK` from persisted radius/days) make ASF/PRRS standstill and trace-back live. Prior "capability absent" claim: **historical/committed-artifact**. **source-verified** current read; no runtime probe.
- Catalog and engine agree on 114-day gestation; no 115-day drift.
- `advanceReproduction` (`livestock-growth.ts`) has no live callers; live Night authority is `advanceReproductionNight` (`advanced-reproduction.ts`).
- `cullClassForHerd` (`livestock-cohorts.ts`) derives an aged-sow cull from persisted age, the 900-day lifespan and the 0.4 replacement floor.
- Four-part ration is live: `SPECIES_RATIONS.swine.required = ['cattle-grain','soy-meal','fodder-roots','mineral-mix']`, `substitutes=['silage']` (`livestock-ration.ts`), with the omit penalty in `evaluateRation`.
