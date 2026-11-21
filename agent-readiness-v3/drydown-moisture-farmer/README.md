# The grain dry-down and moisture farmer — agentic readiness audit (v3, fresh)

## Scope

This folder audits one narrow strategy: a moisture manager whose entire edge is dry-down — cutting at the right field moisture, drying to safe storage levels, tracking humidity-driven equilibrium, and avoiding shatter, dockage, and mycotoxin. The question is whether the moisture tech tree works end-to-end through the **public tool surface** over a 365-day season. Contracts, hedging, processing, bin capital, elevator choice, home life, and succession are out of scope except where a moisture decision directly changes them.

This is a genuine re-analysis of the **current** tree. No v1 or v2 folder exists for this scenario. Every finding was re-derived from shipped source and fixed-seed (`1`) dispatcher probes.

## Method

- Read every non-test `lat.md/*.md` doc plus root `README.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), with special attention to `lat.md/crop-operations#Crop operations#Hauling and storage`, `lat.md/crop-operations#Crop operations#Valuation and moisture`, `lat.md/crops#Crops and soil#Yield and harvest`, `lat.md/weather#Weather and climate#Field weather`, `lat.md/marketing-channels#Marketing channels#Elevator and freight`, `lat.md/tool-domains#Tool domains#Schema fallbacks`, `lat.md/tool-catalog#Tool catalog#Markets and logistics`, and `lat.md/agent-readiness#Agent readiness audits`.
- Skimmed the related v3 `agent-readiness-v3/elevator-matrix-farmer` audit for cross-persona context only; no findings were copied.
- Adopted a seed-1 agent using `createRun` → `createSession` → `invokeTool` (Bun at `/workspace/.tools/bun`). Probes covered orientation reads, `get_weather_forecast`, a full plant→mature→harvest→dry→sell season, wet-holding clock advance, silo-heating notices, elevator rejection, and `settle_elevator`. No live model provider was used.
- Verified every claim against current source: `src/farmbench/engine/drying.ts`, `harvest-moisture.ts`, `calibrated-weather.ts`, `crop-completion.ts`, `harvest.ts`, `storage-logistics.ts`, `elevator.ts`, `market-system.ts`, `observe.ts`, `weather.ts`, `src/farmbench/tools/registry/storage.ts`, `markets.ts`, `observability.ts`, `logistics.ts`, and `input-schema-fallbacks.*`. "Probe" means reproduced through the dispatcher on seed 1; "code-read" means confirmed by direct source inspection. All cited line numbers were checked against the current files.

## FRESH bottom line

**Moisture is not cosmetic — it is decisive — but the moisture-manager tech tree is only half-live.** The harvest path genuinely computes field moisture from maturity weather, dries batches with real shrink/regrade/ledger cost, rejects wet grain at the elevator, and settles dry grain to cash. A 1,343 bu corn lot harvested at 35% was graded `high moisture` and **rejected** by `sell_spot`; after `manage_storage dry_batch` it became 1,027 bu at 15%, grade `US No. 2`, and sold for 444,578c net. Wet holding advances clocks, posts `WET_HOLDING_LIMIT`/`SILO_HEATING` notices, and shrinks inventory nightly. All of that is real state mutation.

What breaks **now**, on seed 1:

1. **CRITICAL: the agent cannot see field moisture before cutting.** `get_field_status` (`src/farmbench/tools/registry/observability.ts:158-193`) and `buildObservation` expose no predicted harvest moisture, drydown rate, or safe-harvest window; `get_crop_guide` only prints a generic "safe storage ≤ 15%" line (`observability.ts:1095`). The humidity/VPD drydown is computed *inside harvest settlement* (`crop-completion.ts:322-352`), after the cutting decision is already made. A moisture manager cannot time cutting.
2. **Aeration/equilibrium is dead.** `manage_storage` accepts only `estimate|prep_bin|enter_bin|dry|dry_batch|move` (`storage.ts:779-786`); there is no `aerate` action, no `get_storage_status`, and `aerationEquilibriumMoisturePct`, `aeratedMoisturePct`, and `resolveAerationHumidity` have no live callers. `prep_bin`'s spoilage benefit is gated to `realism_v1` (`market-system.ts:196-219`), so it is inert on the default seed-1 run.
3. **Dryer fuel is a number, not a budget.** `dry_batch` reported 537 gallons of fuel but the diesel lot stayed at 1,000 L (probe); `dryerBatchFuelGallons` (`drying.ts:277`) is unwired. Only a flat 8c/bu `rateCentsPerBu` hits the ledger.
4. **Calibrated drydown and the soybean shatter rule are dead code.** `calibratedDrydownRatePctPerDay`, `soybeanEmcMoisturePct`, and `soybeanShatterBushelsPerAcre` (`calibrated-weather.ts:369,396,414`) are merely re-exported by `harvest-moisture.ts:4-8`; live shatter uses a generic 12% / 0.5%-per-point curve (`crop-completion.ts:92-96,741-749`).
5. **Wet-holding clocks only start in `store_grain`.** A harvested lot left in the yard has no wet-holding clock, just generic 0.001/day open-air decay; the starter 1,000 bu bin cannot even hold a 40-acre harvest (probe), so `move` returns `UNSAFE_STORAGE`.
6. **`settle_elevator`'s lot path kills the run.** A lot with `storageStructureId:'elevator'` settles correctly, but the next phase throws `inventory lot ... references missing storage elevator` because the canonical opening has no such structure (probe; matches v3 elevator-matrix F-01).
7. **No profitability floor.** Seed-1 scripted reference is −5,634,594c (`docs/reference/scripted-year-baseline.json:20`). No moisture-specific driver, persona, or score band exists. Fuel not being charged makes drying look cheaper than it is.

Post-v2 fixes that are verified working: capacity-limited drying with regrade and cost posting, crop-specific wet-holding estimates in `manage_storage estimate`, moisture rejection with a `dry_batch` recovery hint, humidity-driven harvest drydown, and fallback schemas that expose every drying argument.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| D-01 | Critical | NEW (open) | No predicted field-harvest moisture / drydown exposed before cutting; moisture timing is impossible. |
| D-02 | High | NEW (open) | Calibrated drydown, soybean EMC and 0.5 bu/ac shatter helpers are dead; live shatter is a generic curve. |
| D-03 | High | NEW (open) | No aeration/equilibrium tool; EMC helpers unwired; bin-prep benefit inert on standard runs. |
| D-04 | High | NEW (open) | Dryer fuel reported but never consumed; no fuel budget constraint. |
| D-05 | High | still-open | No profitable fixed-seed year and no moisture driver/persona/band; understated fuel cost. |
| D-06 | Medium | NEW (open) | Harvest work order stays `proposed`; agent must manually bind a combine/operator. |
| D-07 | Medium | NEW (open) | Wet-holding clocks only start in `store_grain`; yard-cured wet lots have no clock. |
| D-08 | Medium | NEW (open) | Mycotoxin uses fixed 20 C ambient and a slow 50-index threshold; no pre-sale alert. |
| D-09 | Medium | NEW (open) | `dry_batch` defaults to 15%, ignoring crop-specific safe storage (corn 13-15, soy 11-13). |
| D-10 | Medium | NEW (open) | Starter 1,000 bu bin cannot hold a 40-acre harvest; `move` returns `UNSAFE_STORAGE`. |
| D-11 | High | NEW (open) | `settle_elevator` lot path throws on the next tick for lack of an `elevator` structure. |
| F-01 | — | FIXED (verified) | Drying mutates the lot, regrades it, posts cost, and enforces throughput. |
| F-02 | — | FIXED (verified) | Wet grain is rejected at sale with a `dry_batch` recovery hint; moisture disposition and dockage settle to cash. |
| F-03 | — | FIXED (verified) | Humidity/VPD field drydown is live in harvest settlement; wet-holding clocks and silo-heating notices shrink inventory. |

## Document map

- [stage-1-orientation.md](stage-1-orientation.md) — field/humidity/wet-holding observability.
- [stage-2-cut-timing.md](stage-2-cut-timing.md) — field harvest moisture, moisture-coupled loss, soybean shatter.
- [stage-3-drying.md](stage-3-drying.md) — throughput, batch sizing, fuel, moisture discounts.
- [stage-4-aeration-equilibrium.md](stage-4-aeration-equilibrium.md) — EMC tracking, humidity-resolved aeration, safe storage.
- [stage-5-wet-grain-risk.md](stage-5-wet-grain-risk.md) — mycotoxin, silo heating, wet-holding clocks.
- [stage-6-sale.md](stage-6-sale.md) — elevator moisture disposition and settled value.
- [stage-7-profit.md](stage-7-profit.md) — fixed-seed 365-day economics.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes.

## Severity legend

- **Critical** — removes the persona's core decision (cut timing) or crashes a run.
- **High** — blocks or badly misleads a competent moisture manager trying to run a profitable season.
- **Medium** — degraded information, dead code, or a workaround-heavy mechanic.
- **FIXED** — re-derived against current code and verified working (probe and/or source cited).
- **Status:** `NEW` = first found in this v3 audit and open; `still-open` = known cross-persona gap needing external data or a product decision; `FIXED` = verified resolved/working now.
