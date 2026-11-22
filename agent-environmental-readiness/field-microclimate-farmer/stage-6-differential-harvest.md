# Stage 6 — Differential harvest

The agent can legally sequence fields differently: `harvest_field` is a per-field work order and harvest settlement produces per-field graded lots with moisture and yield. But the microclimate attributes never enter that reconciliation, so the different outcomes the agent observes come from crop choice, soil and id-hashed weather noise — not from the profile the persona is supposed to exploit.

## What works

- `harvest_field` is registered per field (`tools/registry/field-work.ts:428-435` → `createHarvestWorkOrder`); it binds a machine/operator or leaves a queued order, so two fields can be harvested on different days.
- Completion is real settlement: `applyCropWorkOrderCompletion` computes `biologicalYield(stand.yieldPotentialPerAcre, stand.cumulativeQuality)` (`crop-completion.ts:786-789`), prices moisture-coupled harvest loss (`:802-818`), caps nutrient export by the available soil pool (`:819-825`), applies harvest quality overlay and stone dockage (`:851-863`), and mints a graded inventory lot with `moisturePct` (`:897`). Result data echoes harvest moisture (`:1036`). [[lat.md/crops#Yield and harvest]]
- Per-field GDD does differ in a live run because agronomy feeds `localWeather.tMinC/tMaxC` into `quarterlyCropGdd` (`agronomy.ts:721-730`), and `fieldWeather` adds an id-keyed ±1 °C offset (`weather.ts:45-49`). So identical regional weather already yields *some* non-identical field outcomes — just not the documented microclimate ones.
- Processed lots can be dried/aerated and sold through the ordinary storage/market paths (Stage 5), so a wet-grain penalty is a real cash consequence.

## What is broken or missing for an AI agent

- **No profile reaches settlement.** `crop-completion.ts:786-824` reads only stand potential, cumulative quality, field soil and catalog profiles; there is no `field.microclimate` term. Frost-pocket/elevation effects on accumulated quality would have to arrive through `cumulativeQuality`, but the profile never reaches the GDD/weather path (Stage 2).
- **Harvest moisture is regional and crop-level** (Stage 5): `dailyWeather(seed, day)` at `crop-completion.ts:387` ignores the field and the climate regime, so a slow-drying pocket field and a fast-drying ridge field with the same crop land with the same moisture and dockage.
- **The harvest frost gate is dead** (`weather.ts:670-718`, no callers), so "harvest this frost pocket before the freeze" cannot be expressed as a gated, auditable decision.
- **No per-field reconciliation is published.** The harvest result and `buildObservation` (`:935-969`) carry no differential field-weather, frost, hail or drydown attribution; the agent cannot verify that its microclimate plan worked, only that two lots differ.
- **Kill gates flatten sequencing.** On a hail-active day all young stands die (Stage 4); on frost days soil temperature is clamped identically for all fields (Stage 3), removing two of the decisions a microclimate-aware agent would make before harvest.

## How to fix

- Thread `field.microclimate` through the harvest settlement inputs so `biologicalYield`, `harvestQualityOverlay` and `estimateHarvestMoisture` can include per-field frost/hail/drydown effects, and publish a `microclimateAttribution` block in the result data (`crop-completion.ts:1036`).
- Wire `frostHarvestGate` into `createHarvestWorkOrder` (`field-work.ts:428-435`) with the field-resolved forecast min; include the chosen override and `qualityRisk` in the work-order effect data.
- Add a harvest-planning observation listing each mature field's estimated moisture, days-to-safe-moisture, frost risk and hail exposure, with `harvest_field` as the enabling tool.
- Add a seeded staged-harvest test: two identical stands, profiles differing in drydown rate and frost pocket, harvested on different days → asserted differences in moisture, dockage, yield and net cash; verify the agent can reproduce the ordering through `harvest_field`.

## Evidence

Source-verified: `field-work.ts:428-435`; `crop-completion.ts:786-863,897,1036`; `agronomy.ts:721-730`; `weather.ts:45-49,670-718`; `observe.ts:935-969`. Runtime probes unavailable (EIO); see folder README.
