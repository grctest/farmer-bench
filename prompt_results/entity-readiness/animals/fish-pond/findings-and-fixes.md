# Findings and fixes — fish pond / aquaculture

Evidence: source-verified; no runtime probe.

## FP-01 — Water demand auto-satisfied without metered infrastructure (High)

`pondWaterDeliveredL` returns `demandL` when the farm has no wells and no water rights (`src/farmbench/engine/animal-enterprises.ts:371-375`). The 2000 L/acre/day demand (`:120`) and shortage effects (`:505-526`) are real, but a default farm never sees a shortfall even under drought, so "no caller can declare water adequate" is technically true while the state itself grants adequacy unconditionally.
- **Fix:** require a water source at `buildFishPond`, or model an unmetered catchment with a finite daily capacity and drought factor; stop returning full demand for the absent case.
- **Positive regression:** pond with a rights allocation below demand posts `POND_WATER_SHORTAGE`, loses health and growth.
- **Negative regression:** pond with adequate metered supply shows `waterShortagePct=0` and no health loss.

## FP-02 — Pond care charges wages but binds no worker (Medium)

`careForFishPond` (`:910-970`) posts 500¢ `feed`/`cash` and stamps care even though `CARE_TASK_SPECS.pond` exists (`engine/care.ts:19-35`); there is no `workerAvailable` call in the handler.
- **Fix:** resolve a qualified worker from `state.labour` and return `WORKER_UNAVAILABLE` before posting when none is free.
- **Positive:** available worker → one 500¢ charge and care stamp. **Negative:** no worker → no charge, no stamp, recoverable.

## FP-03 — Symbol names / residue seam (Low)

Brief cites `POND_CAPITAL`, `FISH_GRADE_MULTIPLIERS`; source uses `POND_CAPITAL_CENTS_PER_ACRE` (`:45`), `FISH_GRADE_MULTIPLIER` + plural alias (`:101-107`). Residue is a bounded `residueLb` seam (`:112`, `:899`), not a full land-application credit.
- **Fix:** align doc names; document the residue safe exclusion or add a nutrient credit. Positive/negative: harvest retains residue and keeps pond capital once; no negative stock.

## FP-04 — No named pond disease/treatment model (Low)

Biosecurity is health/survival via water, ration and care; no pathogen id or treatment tool for ponds exists.
- **Fix:** document this or add a pond disease state. Positive/negative: water failure degrades health persistently; no caller health label accepted.

## Verified as current (no finding)

- Fish price is catalog-authoritative at 500¢/lb (`provisional.ts:838-839`, `fishProvisionalPrice()` `animal-enterprises.ts:73`); no 180¢/lb path exists in source or current `lat.md/plan-prompts.md:25`.
- Season 60–330, growth 120 days, 0.005 mortality, 1.5 lb/fingerling, A/B/C thresholds and 1.1/1.0/0.85 multipliers all match the brief at source.
- Harvest requires an active work order; `createWorkOrder` starts `proposed`, so activation is a real prerequisite.
