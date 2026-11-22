# Findings and fixes — storm-tile-blowout farmer

Severity-ranked findings from a source-verified audit of the storm-blowout/drainage-resilience loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`; tool registration, work-order creation/settlement and the tick-system set were checked explicitly. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO`/`Input/output error` on many `src/**` files and both `bun run farmbench --help` and `bun run farmbench catalog check` fail with `CouldntReadCurrentDirectory`; no live model provider was used. Profit evidence rests on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Wind branch of storm blowout probability is unreachable: generated wind is 2–5 m/s vs a `> 8 m/s` trigger; the storm is rain-only. | 2 |
| F-02 | **Critical** | `drainedWaterloggingFactor` is permanently neutral (static `soil.saturation` below its relief threshold), so tile condition and blowouts have zero yield effect. | 3, 7 |
| F-03 | **Critical** | `waterwaySedimentLossKgHa` is dead code — no caller, no settlement, no observation; waterway condition never degrades. | 3, 6 |
| F-04 | **High** | No `repair_tile` tool: the agent cannot order or price repairs; the engine's auto order is born `proposed` and needs manual activation. | 4 |
| F-05 | Medium | Dead/duplicate code around the seam: `agronomy.ts.new` copy, seven uncalled tile helpers, stale unused-exports baseline. | 3, 5 |
| F-06 | **High** | No starting field has drainage; the whole lens is opt-in behind a $38,000 `install_tile` purchase with no surfaced prerequisite. | 1, 5 |
| F-07 | **Critical** | No fixed seed is profitable (−$49k…−$56k); drainage cannot move NAV; no drainage scenario or driver. | 7 |
| F-08 | **High** | No drainage/blowout/capacity/sediment in `FieldObservation`, `buildObservation` alerts or any probability tool; only raw `get_field_status` and a bare notice. | 1, 4 |
| F-09 | Info (works) | Core spine is real: `install_tile`, nightly blowout in agronomy, 91% capacity loss, trafficability effect, auto repair order, cash/ledger settlement, 1460-tick standard wiring. | all |

---

## F-01 — Critical — storm wind trigger is unreachable

- **Evidence:** `stormTileBlowoutProbability` computes `stormIntensity = max(min(1, rainMm/25), min(1, max(0, windMs-8)/12))` and early-returns 0 when `rainMm < 10` and intensity is 0 (`src/farmbench/engine/tile-drainage.ts:359-366`). `dailyWeather` generates `windMs = 2 + 3·uniform(seed,'weather',day,'day',4)` (`src/farmbench/engine/weather.ts:129,140`), so wind ∈ [2,5) and the `windMs > 8` branch is mathematically dead. `fieldWeather` does not modify wind (`weather.ts:348-393`). With neutral year-zero climate (`weather.ts:954-971`), wet-day ceilings are ~8.3/10.6/12.0 mm by month (`weather.ts:72-92,123-126`), so `rainMm/25` maxes near 0.5; `gammaPrecipMm`/`PRECIPITATION_GAMMA` (`calibrated-weather.ts`) are unused by `dailyWeather`.
- **Effect:** a storm never raises risk via wind; the persona's wind-driven blowout premise is inert. Rain still produces nonzero probabilities, so the mechanic is not wholly dead — but it is uncalibrated against the stated trigger.
- **Fix:** generate storm gusts that can exceed 8 m/s on wet days on the `weather` stream (keeping stream isolation), pass wind through `fieldWeather`, and add a seeded assertion that at least one storm day crosses the wind trigger; alternatively switch `dailyWeather` to `gammaPrecipMm` for wet-day amounts and retune the 25 mm normalisation so "storm" is reachable in a single neutral year. [[lat.md/weather#Daily weather]]

## F-02 — Critical — drainage capacity never reaches yield

- **Evidence:** `physicalQuality` calls `drainedWaterloggingFactor(cropNutrients.soil.saturation, field.drainage)` (`src/farmbench/engine/agronomy.ts:972-982`). The helper only returns < 1 when `wfsp > 0.85` (`src/farmbench/engine/tile-drainage.ts:164-177`), but `soil.saturation` is a per-texture constant of 0.415–0.51 (`src/farmbench/engine/soil.ts:89-127,198`) copied unchanged by `updateSoilWithFlux` (`:345-430,385`). `drainedWaterloggingFactor` is also used in the realism path (`src/farmbench/engine/spatial-nutrients-spray-health.ts:66,431-448`), where the same saturation ceiling applies unless a per-cell water-filled pore space is supplied. [[lat.md/crops#Soil]]
- **Effect:** a blowout cuts effective coefficient from 12 to 1.08 mm/day (`tile-drainage.ts:117-133`) but the only live consumer is `tileReopensField` (`agronomy.ts:789-799`). Yield is identical tiled vs untiled vs blown, so drainage resilience cannot change harvested yield, lot value or NAV.
- **Fix:** pass a dynamic water-filled pore space — `soil.waterMm / (soil.saturation * 1000)` or the fraction used by `isTrafficable` (`soil.ts:448-456`) — into both the standard and spatial calls; assert via a seeded counterfactual that a blown field's `physicalQuality`, harvested yield and NAV are lower than a repaired control.

## F-03 — Critical — waterway sediment is dead code

- **Evidence:** `waterwaySedimentLossKgHa` (`src/farmbench/engine/tile-drainage.ts:445-463`) has zero callers in `src/` or `tests/`. `waterwayConveyanceShare` (`:209-213`) and `waterwayAnnualMaintenanceCents` (`:473-477`) are also uncalled. `applyTileBlowout` (`:400-415`) degrades only tile fields; it never touches `waterwayCondition`. The live erosion path is `erosionLossKgHaPerYear` (`src/farmbench/engine/soil.ts:871-885`, called at `agronomy.ts:830-837`) → `soilMemoryYieldFactor` (`src/farmbench/engine/yield.ts:255-264`), which ignores waterway/tile state and caps its yield debit at 15% with a /20,000 divisor (`:262`).
- **Effect:** "sediment leaving waterways" is neither settled nor observable; there is no water-quality credit/penalty and no way to spend on waterway maintenance. [[lat.md/land-water#Drainage]]
- **Fix:** call `waterwaySedimentLossKgHa` in the agronomy tick for fields with a drainage seam, degrade `waterwayCondition` on blowout/high-rain events, route `waterwayConveyanceShare` into the erosion calculation, persist and expose `waterwaySedimentLossKgHa`, and add a seeded test showing lower sediment with a maintained waterway. If sediment is meant to stay advisory, say so explicitly in [[lat.md/land-water#Drainage]] and stop advertising it as a live mechanic.

## F-04 — High — no agent-controlled repair

- **Evidence:** no tool in `src/farmbench/tools` is named `repair_tile` or handles a repair action; the only tile tool is `install_tile` (`src/farmbench/tools/registry/field-work.ts:872-1011`). Blowouts auto-queue `createWorkOrder({ operation: 'construct', effectData: { kind: 'repair_tile', repairCostCents } })` (`src/farmbench/engine/agronomy.ts:616-641`), and `createWorkOrder` sets `status: 'proposed'` (`src/farmbench/engine/scheduler/work-orders.ts:346,406`). Settlement is correct — `crop-operations.ts:921-922` → `applyTileRepairCompletion` (`src/farmbench/engine/crop-interventions.ts:129-184`) restores condition, posts the ledger pair and debits cash — but there is no tool for the agent to initiate it.
- **Effect:** the agent can neither plan nor decline the repair; it can only react to the auto order in `buildObservation`'s proposed-order alert (`src/farmbench/engine/observe.ts:900-919`). The cost and capacity delta are not quoted anywhere.
- **Fix:** add a `repair_tile` work-order tool with `field_id`, engine-derived `repairCostCents: tileBlowoutRepairCostCents(field)`, and the shared bind-or-queue activation path; include `repairCostCents`, before/after capacity and `enablingTool` in the `TILE_BLOWOUT` notice and repair alert. [[lat.md/tool-domains#Work-order tools]]

## F-05 — Medium — dead and duplicate code around the drainage seam

- **Evidence:** `src/farmbench/engine/agronomy.ts.new` duplicates the live agronomy file including the blowout imports (`:56-60`) and block (`:570-644`) but is never imported. Uncalled helpers: `dailyTileDrainageMm` (`tile-drainage.ts:136-145`), `waterwayConveyanceShare` (`:209-213`), `drainageTrafficabilityGain` (`:216-226`), `wetSpotPondingDays` (`:181-203`), `decayTileCondition` (`:429-442`), `tileAnnualMaintenanceCents` (`:466-470`), `waterwayAnnualMaintenanceCents` (`:473-477`). `scripts/unused-exports-baseline.json:183-189` lists `installTile` and `tileBlowoutRepairCostCents` as unused even though they *are* called in `src/` (`field-work.ts:987`, `tile-drainage.ts:405`).
- **Effect:** a fix applied to the duplicate has no effect; multiple competing curves make it ambiguous which helper defines "drainage capacity"; the stale baseline weakens the unused-export gate.
- **Fix:** delete or clearly quarantine `agronomy.ts.new`; either wire each helper (see F-02/F-03) or delete it so one live curve owns each concept; regenerate `scripts/unused-exports-baseline.json` from current callers.

## F-06 — High — the lens is opt-in behind a large install

- **Evidence:** `src/farmbench/engine/scenario.ts` never assigns `drainage` (base field 40 acres at `:367`); the only tool-side producer of a `FieldDrainage` record is `install_tile` (`field-work.ts:872-1011`), which charges `acres × 95000` cents — $38,000 on the 40-acre base field — and refuses frozen ground (`:905-911`). The nightly gate requires `tileInstalled === true` (`agronomy.ts:571-575`). [[lat.md/land-water#Drainage]]
- **Effect:** a naive agent that never installs tile sees zero blowouts and cannot practice the strategy; an agent that does install pays a large upfront cost that current economics never repay (F-02/F-07).
- **Fix:** ship a drainage-aware starting scenario/driver, or make `install_tile` an advertised prerequisite in orientation with `enablingTool` links, and calibrate install/repair cost against the (newly live) yield benefit.

## F-07 — Critical — no profitable seed and no drainage score

- **Evidence:** `docs/reference/scripted-year-baseline.json`: seeds 1/2/3 `profitCents` −5,634,594 / −5,100,325 / −4,928,778, `profitable:false` on all, one harvested lot. `README.md:3-7,48` and [[lat.md/validity-evidence#Baselines]] confirm no profitability floor is enforced because fixed costs/yield need calibration. There is no `drainage` NAV bucket in `src/farmbench/engine/scoring.ts`, no water-quality credit, and no lifecycle/stress scenario that installs tile or reacts to a blowout ([[lat.md/runner-scripts#Lifecycle drivers]]).
- **Effect:** even perfect blowout play cannot close a ~$50k hole; the only drainage-caused cash moves are negative (install/repair debits).
- **Fix:** after F-02/F-03 land, add a seed-1 tiled-and-repaired vs tiled-and-neglected vs untiled counterfactual asserting the expected NAV ordering; rebalance fixed obligations/yields and enforce a published floor in `scripts/check-reference-year.ts` and the V-gates ([[lat.md/validity#Calibration and performance]]); publish a `drainage_resilience` driver band.

## F-08 — High — no structured blowout/capacity/probability perception

- **Evidence:** `FieldObservation` (`src/farmbench/engine/observe.ts:173-190`) and the `buildObservation` field map (`:672-707`) have no drainage fields; `allAlerts` (`:936-973`) has ~30 domain sources but no drainage/blowout/sediment source. The only structured read of drainage is raw `get_field_status` (`src/farmbench/tools/registry/observability.ts:91,173`). The `TILE_BLOWOUT` notice is surfaced only through the 100-item notices slice (`observe.ts:42,477,1006-1007,1232`). No tool calls `stormTileBlowoutProbability`/`tileBlowoutProbability` to expose a risk number. [[lat.md/tools#Observations]]
- **Effect:** the agent cannot see capacity, risk or sediment in its normal loop; it must know to call a specific telemetry tool, and the only prompt-level event is an unstructured notice.
- **Fix:** extend `FieldObservation` and `buildObservation` with `tileInstalled`, `tileBlowout`, `tileConditionPct`, `effectiveDrainageMmPerDay`, `waterwayConditionPct`, `sedimentLossKgHa`; add `drainageAlerts()` and a `get_drainage_risk` read tool with `enablingTool` links to `install_tile`/`repair_tile`/`activate_work_order`.

## F-09 — Info (verified working, no fix required)

- `install_tile` (`field-work.ts:872-1011`): validates args, charges cash, posts a `Tile installation` ledger pair and writes a complete `FieldDrainage` record; its fallback schema exposes `spacingM`, `depthM`, `drainageCoefficientMmPerDay`, `wetSpotFraction`, `waterwayFraction`, `tileCondition`, `waterwayCondition` (`input-schema-fallbacks.json` → `tools.install_tile`). [[lat.md/tool-domains#Schema fallbacks]]
- Nightly blowout chain (`agronomy.ts:570-644,853`) with seeded, per-field/day roll, de-duplication against pending repairs, `TILE_BLOWOUT` notice and auto `repair_tile` work order; verified by `tests/unit/engine/c2-wiring.test.ts:62-127`.
- Real capacity math (`tile-drainage.ts:117-133,233-260`) and real trafficability consequences (`agronomy.ts:789-799`).
- Repair settlement (`crop-interventions.ts:129-184`; `crop-operations.ts:911-923`; `scheduler/index.ts:1192-1210`): clears blowout, restores condition, records inspection, posts cash/ledger.
- Controlled-drainage outlet/block actions with correct `enablingTool: 'install_tile'` rejections (`water-operations.ts:319-389`; `registry/water-operations.ts:99-135`).
- Standard ruleset tick wiring (1460 ticks/year): `systems.ts:14,126,158`; `tick.ts:18-38`; [[lat.md/simulation#Tick ordering]]. Dual-basis scoring (`scoring.ts#scoreFarmRun`).

## Recommended fix order

1. **F-02, F-03** — make drainage capacity and waterway sediment reach yield/settlement; without this there is no payoff for any drainage decision.
2. **F-04, F-08** — give the agent a repair tool, a risk read and observation/alerts for capacity, blowout and sediment so the loop is actionable and perceivable.
3. **F-01** — generate storm-level wind/rain so the named trigger is reachable, and add seeded coverage for it.
4. **F-06, F-07** — publish a drainage-aware scenario, rebalance economics, enforce a profitability floor and add a blowout counterfactual; verify a drainage-aware agent beats a naive one on seed 1.
5. **F-05** — remove the duplicate file and dead helpers, and regenerate the unused-exports baseline so later audits cannot be misled.
