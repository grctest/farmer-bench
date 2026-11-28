# Findings and fixes — fish pond / aquaculture (re-audit 2026-11-28)

Evidence: **source-verified** by direct reads; no runtime probe. Severity per prompt §6. Now-fixed items at end.

## FP-02 — Pond care charges wages but binds no worker (Medium)

`careForFishPond` (`animal-enterprises.ts:913-940`) posts 500¢ `feed`/`cash` and stamps care even though `CARE_TASK_SPECS.pond` exists (`care.ts:148`, `:181`); there is no `workerAvailable` call in the handler (verified: grep found none in `animal-enterprises.ts`).
- **Fix:** resolve a qualified worker from `state.labour` and return `WORKER_UNAVAILABLE` before posting when none is free.
- **Positive regression:** available worker → one 500¢ charge and care stamp. **Negative regression:** no worker → no charge, no stamp, recoverable.

## FP-03 — Symbol names / residue seam drift (Low)

Brief cites `POND_CAPITAL`, `FISH_GRADE_MULTIPLIERS`; source uses `POND_CAPITAL_CENTS_PER_ACRE` (`animal-enterprises.ts:45`), `FISH_GRADE_MULTIPLIER` + plural alias (`:101/:107`). Residue is a bounded `residueLb` seam, not a full land-application credit.
- **Fix:** align doc names; document the residue safe exclusion or add a nutrient credit.
- **Positive/negative:** harvest retains residue and keeps pond capital once; no negative stock.

## FP-04 — No named pond disease/treatment model (Low)

Biosecurity is health/survival via water, ration and care; no pathogen id or treatment tool for ponds exists.
- **Fix:** document this or add a pond disease state.
- **Positive/negative:** water failure degrades health persistently; no caller health label accepted.

## Now-fixed / resolved (not current defects)

- **FP-01 (formerly High) — FIXED.** `pondWaterDeliveredL` no longer returns full demand unconditionally: `src/farmbench/engine/animal-enterprises.ts:375-377` returns `demandL * (1 - droughtSeverity * 0.75)` when no wells/rights exist, and `pondDroughtSeverity` (`:350-358`) derives severity from live `dailyWeather` heat × dryness. Shortage now reaches health (`:512-521`) and mortality (`:524-529`). Source-verified current read (commit `d65e9624`, 2026-11-28); prior "unconditional adequacy" claim is **committed-artifact** dated evidence. No runtime probe authorized.
- Fish price is catalog-authoritative at **500¢/lb** (`animal-enterprises.ts:57`, `FISH_CENTS_PER_LB`; `fishProvisionalPrice()` `:73`; `provisional.ts` `fish-cents-per-lb`). No 180¢/lb implementation exists in current source. The prompt's High-finding condition ("any doc/implementation still returns 180¢/lb") is **not** triggered.
- Season chain 60–330, `FISH_GROWTH_DAYS=120`, `FISH_DAILY_MORTALITY_RATE=0.005`, 1.5 lb/fingerling, A/B/C thresholds and 1.1/1.0/0.85 multipliers all match the brief at source.
- Harvest requires an active work order: `createFishHarvestWorkOrder` (`:409-449`) creates a `proposed` order via `createWorkOrder`; activation is a real prerequisite.
- Fish is absent as a species ID (`catalog/schemas.ts:335` comment); no livestock purchase path acquires it.
