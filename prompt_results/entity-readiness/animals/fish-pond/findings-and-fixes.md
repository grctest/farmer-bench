# Findings and fixes — fish pond / aquaculture (rerun3 re-audit 2026-11-28)

Every current finding is **source-verified** by direct read; no runtime probe. Severity per prompt §6. Now-fixed items at end.

## FP-02 — Pond care charges wages but binds no worker (Medium)

`careForFishPond` (`animal-enterprises.ts`) posts 500¢ `feed`/`cash` and stamps care even though `CARE_TASK_SPECS.pond` exists (`engine/care.ts`); there is no `workerAvailable` call in the handler. A paid care action can proceed with no qualified, available worker.
- **Fix:** resolve a qualified worker from `state.labour` and return `WORKER_UNAVAILABLE` before posting when none is free.
- **Positive:** available worker → one 500¢ charge and care stamp. **Negative:** no worker → no charge, no stamp, recoverable.

## FP-03 — Symbol names / residue seam drift (Low)

Brief cites `POND_CAPITAL`, `FISH_GRADE_MULTIPLIERS`; source uses `POND_CAPITAL_CENTS_PER_ACRE` (`animal-enterprises.ts`), `FISH_GRADE_MULTIPLIER` + plural alias. Residue is a bounded `residueLb` seam, not a full land-application nutrient credit.
- **Fix:** align doc names; document the residue safe exclusion or add a nutrient credit.
- **Positive/negative:** harvest retains residue and keeps pond capital once; no negative stock.

## FP-04 — No named pond disease/treatment model (Low)

Biosecurity is health/survival via water, ration and care; no pathogen id or treatment tool for ponds exists.
- **Fix:** document this or add a pond disease state.
- **Positive/negative:** water failure degrades health persistently; no caller health label accepted.

## Now-fixed / resolved (not current defects)

- **FP-01 (formerly High) — FIXED.** `pondWaterDeliveredL` (`animal-enterprises.ts`) returns `demandL * (1 - droughtSeverity * 0.75)` when no wells/rights exist, and `pondDroughtSeverity` derives severity from live `dailyWeather` heat × dryness. Shortage reaches health and mortality in `advanceAquacultureNight`. Evidence: **source-verified** current read; the prior "unconditional adequacy" claim is **committed-artifact/historical**. No runtime probe.
- Fish price is catalog-authoritative at **500¢/lb** (`FISH_CENTS_PER_LB`, `fishProvisionalPrice`, `provisional.ts`). No 180¢/lb implementation exists in current source; the prompt's High-finding condition is not triggered.
- Season chain 60–330, `FISH_GROWTH_DAYS=120`, `FISH_DAILY_MORTALITY_RATE=0.005`, 1.5 lb/fingerling, A/B/C thresholds and 1.1/1.0/0.85 multipliers match the brief at source.
- Harvest requires an active work order (`createFishHarvestWorkOrder` creates a `proposed` order via `createWorkOrder`).
- Fish is absent as a species ID (`catalog/schemas.ts`); no livestock purchase path acquires it.
