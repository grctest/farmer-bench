# Findings and fixes — soil-erosion runoff farmer

Severity-ranked findings from a source-verified audit of the erosion/runoff operational loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`, through the tool registry, the scheduler/work-order path, the Night settlement order and the agronomy tick. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO`/`Input/output error` failures on many `src/**` paths for every available `bun` binary (even `bun run farmbench --help` fails with `Module not found "src/farmbench/cli.ts"`); no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | P/K runoff is wired but unreachable: loss thresholds P>120 / K>500 kg/ha exceed all default and persona-reachable soil pools; per-tick transport ≤~0.1. | 3, 5 |
| F-02 | **High** | Erosion is a recorded number + ≤15% yield multiplier, not a real topsoil/nutrient debit; no mass balance. | 3, 5 |
| F-03 | **High** | `waterwaySedimentLossKgHa` is dead code (test-only); `install_tile` stores waterway state nothing reads. | 3 |
| F-04 | **High** | No erosion/runoff/slope/cover/complaint observation or alert; `FieldObservation` and `buildObservation` omit them entirely. | 1, 2, 4 |
| F-05 | Medium-High | `managedField` gate excludes bare/unplanted fields — the most erosion-prone state — from erosion and runoff. | 1, 3, 5 |
| F-06 | **High** | Runoff complaint is a 3%-per-year random catalog event, not driven by runoff; `recordNeighbourComplaint` ignores kind. | 4 |
| F-07 | Medium | Cover and "annual rain" inputs are crude uncalibrated proxies; erosion is an Annual-rate snapshot recomputed per tick, never integrated. | 2, 3 |
| F-08 | Medium | Complaint direction inverted (`file_complaint` is farm→neighbour); no tool to respond to a complaint against the farm. | 4 |
| F-09 | Medium | Duplicate/divergent complaint-kind taxonomy; `events-breadth` magnitude band unused by complaint settlement. | 4 |
| F-10 | **Critical** | No fixed seed is profitable (−$49k…−$56k); conservation levers cannot move NAV; no erosion driver/scenario/counterfactual. | 6 |
| F-11 | Info (works) | Erosion/runoff calls are live (not dead); runoff pool debit is real; tillage policy reachable/settling; complaint event settles standing + notice; 1460-tick clock; dual-basis scoring; stewardship report. | all |

---

## F-01 — Critical — P/K runoff is wired but mathematically unreachable

- **Evidence:** `phosphorusPotassiumRunoffKgHa` (`src/farmbench/engine/soil.ts:991-1020`) computes `phosphorusLoss = min(P*0.05, max(0, P−120)*0.01*transport)` and `potassiumLoss = min(K*0.05, max(0, K−500)*0.01*transport)`. Default pools from `INITIAL_NUTRIENTS` (`soil.ts:163-173`) are P 10–20 and K 90–150 kg/ha. Crop uptake and erosion only reduce P/K further; this persona never applies P/K fertilizer, so `max(0, P−120)` and `max(0, K−500)` are always 0. Transport is additionally suppressed: `agronomy.ts:708` passes `precipMm = localWeather.precipMm / 4`, and the live generator's daily rain ceiling (~12 mm, ~17 mm wet, ×1.5 field elevation at most) gives `min(1, precip/40) ≤ ~0.1` before the slope/cover factors. [[lat.md/crops#Crops and soil#Soil]]
- **Effect:** the function is genuinely called (`agronomy.ts:704-711`) and its result genuinely debits soil via `applyNutrientFlux` (`:713-720`), but the debit is always exactly `{0,0}`. Nutrient runoff is a no-op in every reachable state of this persona.
- **Fix:** replace the absolute 120/500 kg/ha cutoffs with agronomic environmental-threshold scaling (e.g. soil-test P saturation / degree-of-saturation or a calibrated band around typical soil-test P/K), so excess pools in the observable range lose material. Feed a real per-rain-event transport depth (accumulate `runoffMm` from `SoilWaterFlux`, `soil.ts:79-86,371-377`) rather than a single tick's `precipMm/4`. Add a seeded integration test asserting that a high-P field loses phosphorus after a heavy-rain day and that `soil.phosphorusKgHa` decreases accordingly; keep the current zeros only for genuinely low-test fields.

## F-02 — High — erosion is a number and a yield haircut, not a soil debit

- **Evidence:** `erosionLossKgHaPerYear` (`soil.ts:871-885`) is called at `agronomy.ts:830-837` and only written to `field.erosionLossKgHa` (`:870`, field shape `field-state.ts:79`). It never touches `soil.organicMatterPct`, `phosphorusKgHa`, `potassiumKgHa`, `activeOrganicNitrogenKgHa`, `bulkDensityGcm3` or a depth field. Its only live consumer is `soilMemoryYieldFactor` (`src/farmbench/engine/yield.ts:255-263`, `erosion = 1 − min(0.15, erosionLossKgHa/20_000)`) called from `agronomy.ts:988-997`, plus the non-scoring `buildStewardshipReport` (`src/farmbench/runner/stewardship.ts:68-71`). [[lat.md/crops#Crops and soil#Yield and harvest]]
- **Effect:** topsoil is never removed. The persona's yield debit is at most 15% (usually 1–10%), and no nutrient/OM fertility actually walks off the field.
- **Fix:** in the agronomy tick, after computing `erosionLossKgHa`, apply it as a real flux: debit a bounded fraction of organic matter and the nutrients bound to the eroded mass from `soil` (e.g. via `applyNutrientFlux` losses and `withOrganicMatter(soil, −δ)`), and accumulate a seasonal `soilLostKgHa` on the field. Route that accumulated loss to `soilMemoryYieldFactor` and to a harvest-result reconciliation. Add a property test that an eroding field ends the season with lower OM/P/K than an otherwise identical no-till control.

## F-03 — High — waterway sediment routing is dead code

- **Evidence:** `waterwaySedimentLossKgHa` (`src/farmbench/engine/tile-drainage.ts:444-463`) has **no production caller**; the only references outside its file are `tests/unit/engine/agronomy-environment-depth.test.ts:60,372-379,660`. It is exported through `src/farmbench/public/engine-production.ts` only as API surface. The `install_tile` tool (`src/farmbench/tools/registry/field-work.ts:872`) validates `waterwayFraction`/`waterwayCondition` (`:934-947`) and persists them into `field.drainage` through `installTile` (`:988-1009`), but no tick system reads them for sediment. [[lat.md/land-water#Land, leases, and water#Drainage]]
- **Effect:** the entire drainage→waterway sediment edge is inert. A grassed waterway changes no erosion, water-quality, or score outcome.
- **Fix:** call `waterwaySedimentLossKgHa({ rainMm: accumulatedRunoffMm, slopePct, waterwayFraction: field.drainage.waterwayFraction, waterwayCondition: field.drainage.waterwayCondition })` in the agronomy tick whenever drainage is present, debit it from the erosion/soil-loss flux, and surface it in `FieldObservation` and the stewardship report. Delete or rewire the orphan export so there is one live sediment curve. Add a seeded test that a tiled field with a degraded waterway loses more sediment than a sound one.

## F-04 — High — erosion/runoff/complaint are invisible to the agent

- **Evidence:** `FieldObservation` (`src/farmbench/engine/observe.ts:170-188`) and its field mapping (`:675-705`) expose only water/temp/GDD/crop/tillageSystem/compaction/soilNitrateKgHa/residueKgHa/amendments/intercrop. A repo-wide search of `observe.ts` for `erosion|runoff|complaint` yields zero matches; the alert assembly imports ~25 `…Alerts()` helpers (`observe.ts:110-162`) but none for erosion/runoff/complaint. There is no `get_erosion_status`, `get_runoff_status`, or `get_water_quality_status` tool in `input-schema-fallbacks.json` or the registry. `get_field_status` (`src/farmbench/tools/registry/observability.ts:94-206`) does expose soil P/K and `soilClass`, so the inputs are partly inferable, but the outputs are not.
- **Effect:** an agent cannot see the state it is supposed to manage, cannot tell whether cover/tillage changed erosion, and gets no enabling hint before damage accrues.
- **Fix:** add `erosionLossKgHa`, `soilLostKgHa`, `slopePct`, `coverPct`, `runoffKgHa { phosphorus, potassium }`, `waterwaySedimentKgHa`, and `soilPhosphorusKgHa`/`soilPotassiumKgHa` to `FieldObservation` and to the `get_field_status` row. Add `erosionAlerts()`/`runoffAlerts()` to `buildObservation` with `enablingTool: 'set_tillage_system'` (and `install_tile` for waterways) so a high-exposure field prompts a tool call. [[lat.md/tools#Agent tools#Observations]]

## F-05 — Medium-High — bare fields bypass erosion and runoff

- **Evidence:** `managedField = field.cropStand !== undefined || field.residueKgHa !== undefined` (`src/farmbench/engine/agronomy.ts:562-563`). When false, runoff is hard-zeroed (`:712`) and erosion falls back to the unchanged `field.erosionLossKgHa` (`:837`). `FieldState.residueKgHa` is optional (`src/farmbench/engine/state/field-state.ts:54`) and opening-state builders set no residue (`scenario.ts`, `opening-scenarios.ts` have no `residueKgHa` assignment).
- **Effect:** a sloping field deliberately left bare (the persona's worst-case conservation choice) accrues no erosion rate and no runoff; the externality vanishes exactly when it should be largest. The gate exists to keep the untouched no-op fixture byte-identical (comment at `agronomy.ts:560-561`).
- **Fix:** keep the no-op hash stable by computing erosion/runoff unconditionally but only *writing* non-legacy fields when the field has crop/residue/eroded-state markers, or initialize `residueKgHa: 0` in opening fields and treat `undefined` as legacy. Prefer seeding a visible bare-field baseline so a conservation agent sees a positive erosion number before it plants. Add a regression test that a bare sloped field reports nonzero erosion.

## F-06 — High — runoff complaint is random, not caused by runoff

- **Evidence:** `neighbour_runoff_complaint` is a catalog event (`src/farmbench/catalog/data/events/events.json:140`, `annual_probability: 0.03`, `duration_ticks: 3`) rolled generically by `createEventSystem` (`src/farmbench/engine/events.ts:85-145`). `applyCommunityComplaintEvents` (`src/farmbench/engine/community.ts:289-335`) keys off the event id via `complaintKindForEvent` (`:270-283`), targets `nearestSensitiveNeighbour` (`:234-250`), calls `recordNeighbourComplaint` (`:196-209`, −12 standing + count) and posts a `COMMUNITY_COMPLAINT` notice. It runs first at Night (`src/farmbench/engine/finance/lifecycle-night.ts:9,21`). No link exists from `field.erosionLossKgHa`, runoff output, soil P/K, or `waterwayFraction` to the event. `recordNeighbourComplaint` takes no `kind` argument, so all complaint kinds cost the same −12. [[lat.md/community-welfare#Community and welfare#Community standing]]
- **Effect:** a runoff complaint is 3% weather, not an externality; conservation choices cannot prevent or provoke it, and the "water-quality" label is cosmetic.
- **Fix:** add a seeded runoff-complaint roll in the Night pass that reads accumulated field runoff/sediment delivered to water bodies plus the presence of a nearby `water_body`/sensitive neighbour (reuse `nearestSensitiveNeighbour` and `driftComplaintRisk` shape), and only then calls `recordNeighbourComplaint`. Pass the `kind` into `recordNeighbourComplaint` so runoff can carry a scaled standing delta (optionally using `events-breadth.ts:42`'s 0.35–0.85 band). Keep the catalog event as a background baseline but gate it on real exposure. Add a test that a high-runoff season raises complaint probability over a no-runoff control.

## F-07 — Medium — cover/rain inputs and erosion integration are uncalibrated

- **Evidence:** `coverPct` is `0.1` bare / `0.6` cropped plus `min(0.2, residueKgHa/20000)` (`agronomy.ts:691-693`); slope is a soilClass letter map (`:565-569`); `annualRainMm` is `900 + localWeather.precipMm*10` recomputed every tick (`:833`). `erosionLossKgHa` is overwritten per tick (`:870`), never accumulated. [[lat.md/crops#Crops and soil#Soil]]
- **Effect:** the lever moves a synthetic index rather than a physical process; there is no season-to-date soil-loss number.
- **Fix:** accumulate runoff/erosive-rain over the season on a field seam; derive cover from actual crop/residue/intercrop state rather than two constants; make slope an explicit field/catalog attribute with the soilClass map as a documented fallback. Add a calibration band for annual soil loss per soil class and slope in `src/farmbench/validity/calibration.ts` so the index is testable. [[lat.md/validity#Validity#Calibration and performance]]

## F-08 — Medium — complaint tool direction is inverted and has no response path

- **Evidence:** `file_complaint` (`src/farmbench/tools/registry/community.ts:458-505`) lowers the *neighbour's* standing by 10 and increments the neighbour's complaint count; its description lists `runoff` as a valid kind. There is no tool to answer, remediate, or contest a `COMMUNITY_COMPLAINT` notice against the farm. `COMMUNITY_COMPLAINT_KINDS` (`community.ts:52-59`) is not imported by the tool.
- **Effect:** the persona's "answer neighbour water-quality complaints" stage has only a farm→neighbour action, which would further harm standing in a real neighbour relationship.
- **Fix:** rename/clarify the existing tool (e.g. `file_complaint_against_neighbour`) and add a `respond_to_complaint` tool that resolves a `COMMUNITY_COMPLAINT` notice with a real, bounded standing-recovery action (e.g. verified conservation practice + cost) via `adjustNeighbourStanding`. Import the canonical kind list.

## F-09 — Medium — duplicate/divergent complaint taxonomy

- **Evidence:** `CommunityComplaintKind`/`COMMUNITY_COMPLAINT_KINDS` (`community.ts:13-19,52-59`) include `'crop_damage'`; `file_complaint` hardcodes `['drift','odour','runoff','noise','trespass']` (`tools/registry/community.ts:472`). `events-breadth.ts:40-43` publishes magnitude bands for complaint events, but settlement uses a flat −12.
- **Effect:** the taxonomy the docs cite is not the taxonomy the tool enforces; the published band is dead data.
- **Fix:** single-source the kind list from `COMMUNITY_COMPLAINT_KINDS` in the tool, and use the breadth band for kind-scaled standing deltas. Add a unit test that every `CommunityComplaintKind` is fileable and that the band drives the delta.

## F-10 — Critical — no fixed seed is profitable; externality cannot move the score

- **Evidence:** `docs/reference/scripted-year-baseline.json` seeds 1/2/3 profitCents −5,634,594 / −5,100,325 / −4,928,778, all `profitable:false`, one harvested lot. `README.md:3-7` and [[lat.md/validity-evidence#Validity evidence#Baselines]] state fixed costs/yield need external calibration and no profitability floor is enforced. With F-01/F-02/F-03, conservation levers change at most a small yield multiplier, so NAV is insensitive to erosion choices. No `LIFECYCLE_DRIVERS`/`SCENARIOS`/`SCENARIO_FAMILIES` entry covers erosion/runoff (`src/farmbench/runner/lifecycle-drivers.ts`, `scenario-library.ts`). [[lat.md/runner-scripts#Scripted runs and runners#Stress packs and scenario families]]
- **Effect:** even a perfect conservation plan loses ~$50k; the benchmark cannot rank or reward the persona's strategy.
- **Fix:** after F-01–F-03 land, add a seeded `conservation_vs_bare` counterfactual asserting lower NAV/yield in the eroding arm and recovery after conservation; rebalance fixed draw/rent/capital or yields and enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates; add a `erosion_response` lifecycle driver/scenario with a `DRIVER_BANDS` band. [[lat.md/validity#Validity#Calibration and performance]]

## F-11 — Info (verified working, no fix required)

- `get_field_status` / `get_fields` reads with soil P/K, `soilClass`, `drainage`, `tillageSystem`, `residueKgHa` (`src/farmbench/tools/registry/observability.ts:94-206`; `observe.ts:170-188,675-705`).
- `set_tillage_system` handler + fallback schema (`src/farmbench/tools/registry/field-work.ts:1167-1186`; `input-schema-fallbacks.json`), `TILLAGE_POLICIES` + per-tick settlement + no-till operation refusal (`tillage-policy.ts:23-60,136-159`; `registry-work-orders.ts:190-194`).
- Erosion and runoff helpers are genuinely called in the agronomy tick (`agronomy.ts:704-720,830-837`) and the runoff result genuinely mutates soil P/K when thresholds are met (`soil.ts:521-562`).
- The `neighbour_runoff_complaint` event rolls from the catalog (`events.ts:85-145`; `events.json:140`) and settles standing + a deduped notice at Night through `community.ts:289-335` via `finance/lifecycle-night.ts:9,21`.
- `install_tile` posts real cash and stores drainage/waterway state (`field-work.ts:872-1009`), even though the waterway fields are inert (F-03).
- Four-phase/365-day clock (1460 ticks; `clock.ts:20`, `calendar.ts:8`), dual-basis scoring (`scoring.ts#scoreFarmRun`), and the non-scoring stewardship report with `erosionLossKgHa` (`stewardship.ts:68-71`). [[lat.md/architecture#Architecture#Rulesets and comparability]]

## Recommended fix order

1. **F-01, F-03** — make runoff and waterway sediment actually move mass at reachable states, so there is an externality to manage (the loop is cosmetic without these).
2. **F-02, F-07, F-05** — make erosion a real, accumulated topsoil/nutrient debit with calibrated inputs, and stop excluding bare fields.
3. **F-04, F-06** — expose erosion/runoff/complaint state and enabling tools before damage; drive the complaint from real runoff rather than a random event.
4. **F-08, F-09** — correct complaint direction, add a response tool, and single-source the taxonomy.
5. **F-10** — rebalance economics, enforce a profitability floor, and publish a conservation/erosion driver and counterfactual; verify a runoff-aware agent beats a naive one on seed 1 once runtime probes are available.
