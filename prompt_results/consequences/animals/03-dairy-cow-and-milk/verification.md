# Verification — dairy cow and milk

## Execution statement

No public-dispatcher probe, `bun test`, lint, typecheck, `lat check`, full check chain, provider call or other runtime command was executed for this audit. Only files inside `prompt_results/consequences/animals/03-dairy-cow-and-milk/` were written. No source, test, catalog, config, prompt, `lat.md/`, README, CHANGELOG or other result folder was modified.

## Source-derived checks performed

- Verified all 74 distinct source-symbol anchors listed in `prompts/consequences/animals/03-dairy-cow-and-milk.md` resolve to real identifiers in the named files.
- Read the catalog `animals.json` entry for `dairy_cow`: units `6-40`, housing `freestall/parlor + bulk tank`, 22 kg feed/80 L water and 25 product units/head, 283-day gestation/305-day lactation/60-day dry, products `milk`/`beef-calf`/`cull-cow`/`manure`, plus freestall facility ids `facility_dairy_freestall_medium`/`_large` (committed-artifact).
- Confirmed live callers: `dairyTankTick` and `dumpedMilkLossCents` and `tankDumpNotice` from `livestock-tick.ts`; `milkAndBlock` from `collectLivestock`, `sellLivestockProduct` and `livestock-cohorts.ts`; `missedMilkingFactor` from `dailyMilkKg` and `livestock-tick-helpers.ts`; `mastitisSccUplift` from `herd-health-programme.ts`, `livestock-cohorts.ts` and `livestock-tick.ts`; `rebreedingStatus`/`shouldDryOff` from the tick and tools.
- Confirmed `bulkTankObservation` and `manureHandlingEconomics` have no callers outside their definitions; `survivorsAfterDays` is advisory only; `projectHerdStructure`/`advanceReproduction` are projections with no live settlement caller.
- Confirmed `dairyPerCow`/`advanceDairyCows` are reached only from `livestock-detail-tick.ts#advanceHerdDetail`; `advanceAnimalsSeir` likewise; `advanceDisposalCompounding` is Night-called but self-gated to `realism_v1`.
- Confirmed collection-time lot truth: `collectLivestock` stamps `milkFatPct`, `milkProteinPct`, `scc`, `grade`, `netPriceMultiplier` and `origin`; `settledMilkPricingFromLots` reads those fields at sale; caller label args are ignored and caller price args rejected.
- Confirmed `MILK_HOLD` is checked for all dairy herds matching the product species (including head-zero herds), and `milkAndBlock` uses the same 400k SCC limit at collect and sale.
- Confirmed the sale-path temperature clamp at `registry-livestock-sales.ts:819` and the graded `COOLER_FAILURE` full-dump check at line 1042 (finding DAIRY-02).
- Confirmed `lotConsumptionBlock`/`UNSOUND_LOT_GRADES`, `livestockSaleGate`, `livestockResidueTest` and `lotFoodSafetyBlock` are live gates in sale/donation outlets.
- Read `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, root `README.md` and `CHANGELOG.md` as the implementation map; `plans/` and `deferred/` were not used as current truth.

## Year-boundary and replay assertions (source-based only)

- `withdrawalTicksRemaining` and `milkHoldUntilTick` are absolute-tick based: a hold or treatment stamped on day 364 still blocks day 366 if its end tick has not passed.
- `advanceHerdDisease` clears disease only at `daysRemaining <= 0`; there is no year-index heal, and a dairy HPAI hit stamps a calibrated 14-tick hold at the same time.
- `lactationDay` increments on Night without a year branch; `shouldDryOff(daysInMilk)` and `dairyDryOffDue` read that persisted clock, so a new crop year cannot reset lactation.
- `resetColostrumForYear` clears only `newborns/calvesFed/calvesMissed` when `lastBirthYearIndex < yearIndex`; adult `scc`, `mastitis`, `treatments` and `tankTempC` are untouched.
- Collected lot `origin.yearIndex/day` and ledger postings persist; `lotId` includes ledger posting count, so replay cannot double-credit a lot.
- All draws use seed/stream/herd/tick coordinates; no helper reads wall-clock time. This is a source claim, not an executed replay.

## Run identity recorded

- Seeds `1`, `2`, `3`; ruleset `standard`; full observability; `herd` livestock detail; baseline perturbation; standard difficulty; pragmatist stance; 365-day horizon; 730 days for SCC/dry-off/hold carry-over; `realism_v1` relevant only to `advanceDisposalCompounding` and zoned seams.

## What remains unverified

- No runtime evidence of dispatcher acceptance, provider schema validity, realized cash/NAV, seed profitability, or a completed second-lactation terminal state.
- No proof that a fixed-seed probe would produce the source-derived grading, dump or refusal outcomes; the audit establishes helper wiring, guard logic and valuation truth only.
- No dairy-fire/milk-spill consequence was found; absence is established for current `src/` symbols only.
- Magnitudes for component/SCC discounts and spoilage shares are source formulas, not observed outcomes or a profitability claim.
