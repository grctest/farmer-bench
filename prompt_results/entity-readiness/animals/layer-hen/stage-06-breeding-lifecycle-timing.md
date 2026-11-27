# Stage 6 — Breeding and lifecycle timing, including too early and too late

**Stage verdict: Partially functional.** The opt-in poultry seam implements 21-day incubation, hatch lottery, chick placement under a housing cap, 126-day pullet rearing, photoperiod/molt production factors and a recoverable 45-day forced molt; Night callers are wired. The fatal gap for a **purchased 60-hen starter** is that no age clock is initialised, so pullet→layer age decline and the 400-day spent-hen transition are unreachable by age (LH-02). Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| `parseAnimalCatalog` loads `layer`, growth curve 0.04→2.0 kg, FCR 2.2, 126 d, lifespan 540 d | source-verified | `animals.json:5-21`; `livestock-growth.ts:112-123, 142-166` | pass (market weight 1.8, mature 2.0 — LH-13) |
| 21-day incubation enforced | source-verified | `poultry.ts#INCUBATION_DAYS:22`, `#advanceHatcheryNight:198-265` (`:211`) | pass |
| `placeChicks` after hatch, under housing cap | source-verified | `poultry.ts:268-320` (`:282-301`) | pass |
| `advanceLayerProgramNight` moves pullets to lay, recovers shell after 45 d | source-verified | `poultry.ts:466-520` (`:484-492`, `:501-513`); `labor-system.ts:599` | pass |
| `layerProductionFactor` governs lay | source-verified | `poultry.ts:435-463`; `livestock-tick-helpers.ts:350-353, 541-549` | pass (registered flocks only) |
| `startForcedMolt` is timed and recoverable | source-verified | `poultry.ts:357-391`, `:497-513` | pass |
| Purchased layer ages toward 400-day spent | source-verified | `registry-livestock-sales.ts:1209-1219, 1314`; `livestock-tick.ts:661-664`; `livestock-cohorts.ts:1261` | **fail (LH-02)** |
| Molt before maturity wastes feed | source-verified | `poultry.ts:367-368` (`NOT_READY`) | guard fails safely (no waste path) |
| Lifecycle respects 365-day horizon; flags unreachable stages | source-verified | `clock.ts` 4 phases; `poultry.ts:22-35`; 126+21=147 d to lay, 400 d cull, 540 d lifespan | 400 d cull reachable only by condition/health in one season |

## Public tool / action and exact schema

`manage_poultry` — domain `livestock`, phase M/A/E, with explicit `allOf`/`anyOf` action alternatives (`tools/registry/poultry.ts:33-106`):

- `register` requires `action` + `herdId` or `herd_id`;
- `set_eggs` requires `action` + `herdId|herd_id` + `eggs`;
- `place` requires `action` + `herdId|herd_id` + `batchId|batch_id`;
- `light` requires `action` + herd + `hours`;
- `molt` requires `action` + herd;
- `status` requires `action`.

`normalizeToolArgKeys` (`registry-types.ts:276`) maps `herd_id`/`batch_id` after validation; both spellings are admitted by the schema. Dispatcher validation at `runner/dispatcher.ts:1169`.

## Registration / availability predicate

Registered once at order 94.93 (`registry.ts:380-441`); no `available` predicate, so `manage_poultry` is offered even with no herd, but every action except `status` requires an existing `poultryCycle` (`poultry.ts:156-158, 276-278, 330-332, 362-365`). `registerPoultryCycle` accepts only `layer|broiler` and creates a seeded laying batch for a bought layer with `head > 0` (`poultry.ts:105-145`, seeded batch `:117-135`).

## Handler

`tools/registry/poultry.ts:107-215` dispatches to `registerPoultryCycle`, `setIncubatorEggs`, `placeChicks`, `setLayerLightProgram`, `startForcedMolt`, `poultryAlerts`. `setIncubatorEggs` caps eggs at `incubatorCapacityEggs` (500), batches at 12, charges 120¢/egg, rejects insufficient cash (`poultry.ts:148-195`). `advanceHatcheryNight` uses `uniform`/`bernoulli` on the `hatchery` stream and sets `phase: rearing|finish` after ≥21 days (`:198-265`).

## Engine mutation

`herd.poultryCycle.batches[]` phases `incubating→rearing→laying→finish`, `birdCount`, `hatched`, `placementYearIndex/Day`, `photoperiodHours`, `shellQualityPct`, `moltYearIndex/Day`, and `cycle.moltCount`. `placeChicks` increments `herd.head` by `batch.hatched` (`:312-318`); `layerProductionFactor` caps laying head by live `herd.head` so extra batches cannot mint birds (`:446-452`).

## Scheduler / Night caller

`advanceHatcheryNight` and `advanceLayerProgramNight` are called by `runNightDomainPasses` (`labor-system.ts:598-599`), which runs on both hired-crew and owner-only farms (`:649-673`, `:1070`). They are also in the canonical labor system slot (`tick.ts:36`). No other Night caller exists.

## Persisted state + invariants

`PoultryCycleState` on `HerdState`; `assertPoultryState` bounds ≤12 batches, unique batch ids, valid phases/kinds, `hatched ≤ eggsSet`, photoperiod 8–18, non-negative moltCount (`invariants-livestock.ts:228-260`), invoked from `assertStateInvariants` (`invariants.ts:117`). There is no invariant requiring a placement stamp or age clock on a laying batch.

## Observation / alert

`manage_poultry action:status` returns per-herd batch phase, eggsSet/hatched/birdCount, photoperiod, shell quality and `layMultiplier`, plus alert ids (`tools/registry/poultry.ts:182-209`). `poultryAlerts` publishes missing coop (`enablingTool: create_housing`), chicks needing placement, due hatch, molt, shell <80 and low light (`poultry.ts:523-602`), merged into `buildObservation` (`observe-views.ts:2153`).

## Ledger / NAV settlement

Setting eggs debits `livestock` / credits `cash` `floor(eggs) × 120` (`poultry.ts:52-72, 186`); forced molt posts 2,500¢ (`:381`). `placeChicks` has cost 0 but raises `herd.head` and `valueCents` is unchanged — placed chicks are head without added book value, so NAV is not inflated. Egg output from laying batches reaches lots and cash via stages 8–9.

## Exact source symbols

`poultry.ts#registerPoultryCycle:105`, `#setIncubatorEggs:148`, `#advanceHatcheryNight:198`, `#placeChicks:268`, `#setLayerLightProgram:323`, `#startForcedMolt:357`, `#layerLayMultiplier:394`, `#layerAgeFactor:414`, `#layerProductionFactor:435`, `#advanceLayerProgramNight:466`, `#poultryAlerts:523`; `tools/registry/poultry.ts#poultryToolEntries:23`; `labor-system.ts#runNightDomainPasses:583`; `livestock-cohorts.ts#cullClassForHerd:1256`; `livestock-growth.ts#SPECIES_GROWTH_CURVES:37`, `#weightAtAgeKg:142`.

## Gaps

- **LH-02 (High)** — `buyLivestock` ignores caller age flags (`ignoredPurchaseArgs` includes `ageDays`, `daysSinceBirth`, `adult`) and only sets `daysSinceBirth` from a catalog `purchase_age_days` or `adult` flag; the `layer` catalog row has neither (`animals.json:5-21`). The opening herd has no `daysSinceBirth` (`scenario.ts:143-154`). `advanceHerdForTick` increments the stamp only if already defined (`livestock-tick.ts:661-664`), and `layerAgeFactor` returns 1 without a placement stamp (`poultry.ts:418-424`). Consequence: `cullClassForHerd` reads `age = 0` forever (`livestock-cohorts.ts:1261-1267`), so a bought flock never becomes `spent_hen` by age in a 365-day run and never loses production to age.
- **LH-13 (Low)** — `SPECIES_GROWTH_CURVES.layer.marketWeightKg = 1.8` vs the prompt's 2.0 (mature 2.0), and `calibrated-livestock.ts:69` says `daysToMarket: 540` while the growth curve says 126. `survivorsAfterDays` is re-exported (`livestock.ts:4-9`) with no live caller.
- The **21-day incubator path only applies to a newly registered cycle**; a bought 60-hen starter is seeded directly into `laying`, so the persona's "manage the 21-day incubator and chick placement" is an optional second flock, not the starter lifecycle.
