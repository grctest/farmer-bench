# Findings and fixes — fish pond / aquaculture (renewed analysis, 2026-11-30 current-source trace)

Every claim below is **source-verified** by direct reads of current `src/`; no runtime provider, dispatcher probe or full test suite was run. Severity per prompt §6; each remaining finding has an exact file/symbol fix and positive/negative regression scenarios.

## Still open in current source

## FP-03 — LOW — Symbol names / residue seam drift

**Finding.** The brief cites `POND_CAPITAL`, `FISH_GRADE_MULTIPLIERS`; source uses `POND_CAPITAL_CENTS_PER_ACRE` and `FISH_GRADE_MULTIPLIER` (with a plural alias). Residue is a bounded `residueLb` seam, not a full land-application nutrient credit.

**Fix.** Align doc names; document the residue safe exclusion or add a nutrient credit.

**Positive regression.** Harvest retains residue and keeps pond capital once. **Negative regression.** No negative stock is possible.

## FP-04 — LOW — No named pond disease/treatment model

**Finding.** Biosecurity is health/survival via water, ration and care; no pathogen id or treatment tool for ponds exists.

**Fix.** Document this or add a pond disease state.

**Positive regression.** Water failure degrades health persistently. **Negative regression.** No caller health label is accepted.

## Resolved since the prior audit

- **FP-01 (formerly High, no pond drought water behaviour) — RESOLVED:** `animal-enterprises.ts#pondWaterDeliveredL` returns `demandL × (1 − pondDroughtSeverity × 0.75)` when no wells/rights exist; `pondDroughtSeverity` derives severity from live weather, and shortage reaches health/mortality in `advanceAquacultureNight`.
- **FP-02 (pond care charges wages but binds no worker) — RESOLVED:** `animal-enterprises.ts#careForFishPond:932` now calls `workerAvailable(candidate, 1)` before posting the 500¢ charge and care stamp.
- **Fish price 180¢/lb premise — RESOLVED:** `FISH_CENTS_PER_LB`/`fishProvisionalPrice` resolve the catalog `fish-cents-per-lb` row at 500¢/lb; no 180¢/lb implementation exists.
- **Siting constant — RESOLVED:** `community.ts#WATER_SETBACK_MIN_DISTANCE_M` is newly exported.

## Verified as current (not findings)

60–330 season chain, 120-day growth, 0.005 daily mortality, A/B/C grade multipliers, work-order-gated harvest and `fishProvisionalPrice` source tagging are live at source.
