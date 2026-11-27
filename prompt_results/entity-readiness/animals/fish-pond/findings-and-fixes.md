# Findings and fixes — fish pond / aquaculture

Severity: **Critical** = core-loop blocker, state corruption, harness crash or money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

All findings are `source-verified` from current `src/`; no dispatcher probe was executed (`runtime-probed: none`). Committed artifacts are dated evidence only.

---

## FP-01 — Critical — A fixed-seed fish year cannot be profitable under shipped constants

The per-fingerling charge is `FINGERLING_COST_CENTS (200) + FISH_FEED_CENTS_PER_FINGERLING (100) = 300¢` (`animal-enterprises.ts:29-30,525-526`) while maximum payable revenue per stocked fingerling is `1.5 lb × 180¢/lb = 270¢` because `sellFish` caps the lot at the `US No. 1` quote (`animal-enterprises.ts:772`; `market-sale-paths.ts:22-23,153-173`). Mortality (`0.005/day`, `:89,374`) and care (`500¢/acre/day`, `:82,696`) widen the loss. Catalog price is a provisional 180¢/lb (`catalog/provisional.ts:836-844`). This is a source-derived impossibility, not a runtime claim.

**Fix.** In `src/farmbench/engine/animal-enterprises.ts`, recalibrate `FISH_CENTS_PER_LB:33` / the `fish-cents-per-lb` provisional row (`catalog/provisional.ts:836-844`) or `FINGERLING_COST_CENTS:29` so that `FISH_LB_PER_FINGERLING × price × FISH_GRADE_MULTIPLIER.A > FINGERLING_COST_CENTS + FISH_FEED_CENTS_PER_FINGERLING` under ≥55% survival, and apply FP-02 so the A multiplier is not capped away. Register the new price band in `validity/calibration.ts# CALIBRATION_BANDS:1118-1128`.

- **Positive regression:** seed 3 / standard / canonical opening, 1-acre owned pond, 500 fingerlings stocked day 60, daily care, harvest day 180, sell all → computed terminal NAV minus opening NAV > 0 with grade A.
- **Negative regression:** same path with current constants, or with care skipped / grade C / 21st pond → NAV delta ≤ 0 or explicit refusal; assertion on the positive margin fails.

## FP-02 — High — Sale ignores persisted grade; the 1.1 A multiplier never reaches cash

`harvestFishPond` stores `grade` A/B/C on the `fish` lot (`animal-enterprises.ts:614,636-645`) and books `valueCents` with `FISH_GRADE_MULTIPLIER` (`:77-81,615-619`), but `sellFish` passes `grade: 'US No. 1'` to `settledLotPriceCents` (`:768-774`). `qualityAdjustedPriceCents(180,'US No. 1') = 180` (`market-sale-paths.ts:22-23,60-69`), and the payable price is `min(lotValuePerLb, 180)` (`:153-173`), so A (198¢/lb booked) pays 180 while C (153¢/lb) correctly pays 153. The advertised A premium is dead at settlement.

**Fix.** `src/farmbench/engine/animal-enterprises.ts#sellFish:768-774` — pass `grade: lot.grade` and, if the fish grade table is distinct from `GRADE_DISCOUNTS`, supply an explicit `basePriceCentsPerUnit` derived from `FISH_GRADE_MULTIPLIER[lot.grade]` so the graded quote equals `180 × multiplier`. Do not accept a caller price.

- **Positive regression:** harvest a grade-A lot and sell → `revenueCents ≥ round(qty × 198)` and ledger `livestock_sales` credit matches.
- **Negative regression:** sell a grade-C lot → `revenueCents ≤ round(qty × 153)`; a caller-supplied `price` argument is ignored or rejected as `REJECTED_PRICE_ARG_KEYS` (`input-schema-fallbacks.ts:19-29`).

## FP-03 — High — 2000 L/acre/day water demand is a written-only value

`POND_WATER_L_PER_ACRE_DAY=2000` (`animal-enterprises.ts:90`) is assigned to `waterLPerAcreToday` every stocked Night (`:388`) and `careForFishPond` claims to water (`:725`), but no code reads the field, no water source is consulted, no shortage changes health/mortality/grade, no shortage notice exists, and the requirement is omitted from `get_fish_pond_status` (`crop-animal-expansion.ts:556-565`). The design authority (`lat.md/land-water.md#Water rights`: `waterSourceDroughtAvailability`, `checkIrrigationFeasibility`) is never called by aquaculture.

**Fix.** `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight:357-390` — resolve a water source from `state.extendedSystems.water` / `catalog/water.ts#selectWaterSource`, compare delivered litres to `acres × POND_WATER_L_PER_ACRE_DAY`, apply shortfall to `healthPct` and `mortality`, and emit `POND_WATER_SHORTAGE` via `addNotice:333-346`. Publish the requirement in `#fishPondStatus:259-271` and the tool economics block (`crop-animal-expansion.ts:556-565`).

- **Positive regression:** a pond with an adequate source keeps health/mortality on the baseline path; a drought-cut source produces a lower survival and a `POND_WATER_SHORTAGE` notice.
- **Negative regression:** with no water source or supply below demand, a caller cannot declare water adequate — there is no water-adequate argument accepted by any fish tool; health gain from care cannot mask the shortfall in the same Night.

## FP-04 — High — Mortality never removes stock; no disposal or dead-fish guard

`advanceAquacultureNight` decays `survivalPct` (`:374-378`) but copies `fingerlings` unchanged (`:383-389`). No integer death is removed, no disposal cost is posted, no dead-fish inventory/receivable exists, and `assertExpansionState` does not bound health/survival (`invariants-extra.ts:164-178`). `fishPondStatus` exposes survival before harvest (`:270`), but deaths reach cash only as a harvest weight haircut (`:607`).

**Fix.** `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight:357-390` — compute integer deaths `d = fingerlings − round(fingerlings × (newSurvivalPct/oldSurvivalPct))`, write the reduced `fingerlings`, post a disposal cost with `postLedgerEntry` (`:12`), and add a `POND_MORTALITY` notice. Extend `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState:164-178` with `0 ≤ healthPct ≤ 100`, `0 ≤ survivalPct ≤ 100`, `growthDays ≤ FISH_GROWTH_DAYS`, and `fingerlings ≥ 0`. In `#sellFish:749-755`, keep the inventory gate but add an explicit `DEAD_FISH_NOT_SALEABLE` code path.

- **Positive regression:** after 120 nights the pond's integer `fingerlings` equals harvested survivors + cumulative integer deaths; a disposal ledger posting exists; no receivable references dead fish.
- **Negative regression:** a state with negative fingerlings, survival >100 or growth >120 fails `assertStateInvariants` on the next tick; a sale of a zero/dead-fish lot is rejected with a specific code, not paid.

## FP-05 — High — Feed is cash-only; no ration state reaches weight gain

Feed cost is charged once at stocking (`:525-537`) and folded into the same ledger line as fingerlings. Growth is a day counter gated only on `healthPct >= 50` (`:379-382`), and harvest weight is `surviving × 1.5 × growthFactor` (`:607-612`). There is no `feed_fish` tool, no ration field in `FishPondState` (`:148-163`), no overfeed/water-fouling and no underfeed/stunting. The prompt's rule "a feed action that changes cash but never changes fish weight is a High finding" applies directly.

**Fix.** `src/farmbench/engine/animal-enterprises.ts` — add a ration field to `#FishPondState:148-163`, expose a feed action through `src/farmbench/tools/registry/crop-animal-expansion.ts:394-426` (or fold ration into `#careForFishPond:680`), charge `FISH_FEED_CENTS_PER_FINGERLING` once from a rational feed state, and make `#advanceAquacultureNight:379-382` scale `growthDays`/health by ration adherence (overfeed → health/water penalty; underfeed → sub-1.5 lb). Publish ration in `#fishPondStatus:259-271`.

- **Positive regression:** feeding to plan yields 1.5 lb at day 120 with one 100¢/fingerling charge reconciled to the ledger.
- **Negative regression:** underfeeding yields <1.5 lb and a lower grade; overfeeding lowers health/water and reduces sale value; neither changes cash without a matching weight/grade effect.

## FP-06 — High — Season bounds are advisory-only

`AQUACULTURE_SEASON_CHAIN` 60→330 (`lifecycle-chains.ts:318-357`) is imported by `advanceAquacultureNight`, which only emits a `POND_SEASON` notice when `clock.day` equals 60 or 330 (`animal-enterprises.ts:347-355`). Stock, care, harvest and sell contain no season check; `availableToolsForState` does not consult the window. Horizon arithmetic shows 120-day growth fits (60→180≤330), so this is a gating defect, not impossibility.

**Fix.** `src/farmbench/engine/animal-enterprises.ts` — add `OUT_OF_SEASON` guards to `#stockFishPond:501`, `#careForFishPond:680`, `#harvestFishPond:571` and `#sellFish:741` using `POND_SEASON_START_DAY`/`END_DAY`; gate fish tools in `src/farmbench/tools/registry.ts#availableToolsForState:498-517`; publish both bounds in `#fishPondStatus:259-271`.

- **Positive regression:** stock/harvest on days 60–330 succeed; a harvest at day 180 mints a lot.
- **Negative regression:** stock at day 59 or harvest at day 331 is refused with `OUT_OF_SEASON` and unchanged state; `get_lifecycle_chain` still advertises the same bounds.

## FP-07 — Medium — Harvest work-order plumbing and schema parity

`createFishHarvestWorkOrder` (`animal-enterprises.ts:275-316`) is only called inside `harvest_fish_pond` when no `workOrderId` is supplied (`crop-animal-expansion.ts:442-468`), so there is no standalone tool despite the prompt's lifecycle. The advertised schema for `harvest_fish_pond` is `["action","pondId"]`+common keys; `workOrderId`/`work_order_id` are absent from `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:422-571`), though the handler reads them (`crop-animal-expansion.ts:440`). Dispatch accepts them through the broad domain validation schema (`registry.ts:221-240`), a parity mismatch. After a successful harvest, the completed order with `cropId:'fish'` is treated as a crop work order and recorded as a settlement failure (`crop-completion.ts:1460-1467`; `scheduler/index.ts:114-143,1660-1690`).

**Fix.** Register `create_fish_harvest_work_order` in `src/farmbench/tools/registry/crop-animal-expansion.ts` around order 151; add `workOrderId`/`work_order_id` to `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:422`) or a per-tool key entry in `input-schema-fallbacks.json`; skip crop settlement in `src/farmbench/engine/scheduler/index.ts:1660-1690` when `effectData.kind==='harvest_crop' && effectData.cropId==='fish'`.

- **Positive regression:** agent creates a `proposed` order via its own tool, activates with machine+operator, completes harvest; no `settlementFailedReason` appears after the next Night.
- **Negative regression:** harvest without an active order returns `WORK_ORDER_REQUIRED`/`WORK_ORDER_NOT_ACTIVE`; a repeated settle sweep does not duplicate notices.

## FP-08 — Medium — Care is not a `CARE_TASK_SPECS` task, binds no labour, and is advertised under a phantom name

The real tool is `manage_fish_pond` (`crop-animal-expansion.ts:570-594`); `care.ts#CARE_TASK_SPECS:48+` has no pond task, `careForFishPond` creates no work order and posts no labour hours (`animal-enterprises.ts:690-737`), and its cost is `500×acres` (`:696`) rather than the published flat 500¢. `providers/prompt.ts#EXPANSION_TOOL_NAMES:194` and `observe-alerts.ts:1143` advertise `care_for_fish_pond`, which is not registered.

**Fix.** Add a `pond` task to `src/farmbench/engine/care.ts#CARE_TASK_SPECS:48`; bind a qualified worker or work order in `src/farmbench/engine/animal-enterprises.ts#careForFishPond:680-737`; reconcile the flat/per-acre cost at `:696`; replace both `care_for_fish_pond` strings with `manage_fish_pond` (`providers/prompt.ts:194`, `observe-alerts.ts:1143`).

- **Positive regression:** care binds an employed, qualified worker, charges exactly 500¢ for a 1-acre pond, and bumps health; the prompt/alert name resolves via `findTool`.
- **Negative regression:** no available worker → `NO_CREW` with `hire_worker`; a skipped-care pond drifts health and receives `POND_CARE_DUE`; no charge occurs on a refused call.

## FP-09 — Medium — Too-early harvest refused rather than degraded; timing bounds not published

`harvestFishPond` returns `NOT_READY` when `growthDays < 120` (`animal-enterprises.ts:605-606`); `growthFactor` is always 1 when ready (`:608`), so early harvest never yields a sub-1.5 lb lot or a lower grade. `fishPondStatus` publishes `daysRemaining` but not `FISH_GROWTH_DAYS` or the 60/330 season bounds (`:254-272`). Too-late mortality compounding exists (`:357-378`) but is not published as a risk.

**Fix.** `src/farmbench/engine/animal-enterprises.ts#harvestFishPond:605-613` — allow early harvest with `growthFactor = min(1, growthDays/120)` already computed and grade derived from health/growth; publish `FISH_GROWTH_DAYS`, `POND_SEASON_START_DAY`, `POND_SEASON_END_DAY` and a late-harvest mortality estimate in `#fishPondStatus:259-271`.

- **Positive regression:** day-90 harvest produces <1.5 lb and a lower grade/price; day-120 harvest produces 1.5 lb grade A.
- **Negative regression:** harvest before stocking or without an active order still refuses; observation exposes the 120-day target and season bounds.

## FP-10 — Medium — No pond aftermath, mass balance, or pond-ID invariant

Harvest strips the biological fields (`animal-enterprises.ts:647-674`) but leaves the full-value structure (`:481-491`, `scoring.ts:465`), with no mud/residue stock, nutrient credit, disposal posting or mass-balance equation. `assertExpansionState` (`invariants-extra.ts:164-178`) omits pond-ID uniqueness and the per-acre cap; `uniqueNoticeId` (`:456`) only guards at write time.

**Fix.** `src/farmbench/engine/animal-enterprises.ts#harvestFishPond:647-674` — record a bounded residue/nutrient seam (or an explicit safe-exclusion constant) and retire/revalue the structure; extend `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState:164-178` with unique pond ids and a `fingerlings ≤ floor(acres × MAX_FINGERLINGS_PER_ACRE)` assertion.

- **Positive regression:** fingerlings+feed in equals harvested lb + integer mortalities + residues out; a harvested pond no longer scores as a live 400,000¢ asset unless that value is real.
- **Negative regression:** a hand-built duplicate pond id or over-stocked acre fails `assertStateInvariants` on the next tick; negative residue stock is rejected.

## FP-11 — Medium — Weather/drought and pre-build siting are not read

`advanceAquacultureNight` draws `uniform(seed,'weather',clock.day, coordinate, 0)` with a pond-specific coordinate (`animal-enterprises.ts:359-365`) rather than `weather.ts#dailyWeather` temperature/precipitation/drought, and uses that draw only as a binary stress bump (`:373`). No pre-build siting/water-source readout exists (`w3-read-tools.ts:100-107` only reads existing ponds).

**Fix.** `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight:365-373` — consume `src/farmbench/engine/weather.ts#dailyWeather` and a drought state (or `catalog/water.ts#waterSourceDroughtAvailability`) to set the stress term; publish a field-level pond-suitability/water-source preview in `src/farmbench/tools/registry/w3-read-tools.ts#aquacultureForField:100-107` before a pond exists.

- **Positive regression:** a hot/dry day with a depleted source raises mortality and lowers survival; an agent can see the source before `build_fish_pond`.
- **Negative regression:** benign weather leaves mortality at the 0.005 baseline; an over-stocked or silted site is visible or refused before capital is spent.

## FP-12 — Low — No fish lifecycle or reference evidence

`lifecycle-drivers.ts#aquaculture_year:193-198,937-943` only calls `get_enterprise_status`, which has no aquaculture content (`registry/diversification.ts:362`). The published 365-day reference (`docs/reference/scripted-year-baseline.json`) is a crop-and-layer script; `runner/scripted.ts` contains no fish calls. Therefore no fixed-seed fish NAV delta is published, and the audit cannot cite a committed fish result.

**Fix.** Add an `aquaculture` scenario lane in `src/farmbench/runner/lifecycle-drivers.ts`/`scenario-library.ts` that drives `build_fish_pond → stock_fish_pond → (Night ticks) → harvest_fish_pond → sell_fish` on a profitable seed, and publish its NAV/cash delta alongside the existing 113 lenses per `lat.md/validity-evidence.md#Counterfactual lens harness`.

- **Positive regression:** a committed artifact records a positive, reproducible fish-lane delta with a profitable-seed check; `check-reference-year` recomputes it.
- **Negative regression:** with no pond built the lane produces no delta; a drift in fish constants fails the published hash/delta gate.

## FP-13 — Low — Named-symbol and schema drift

The prompt expects `POND_CAPITAL`, `FINGERLING`, `FISH_FEED`, `FISH_GRADE_MULTIPLIERS`, `AQUACULTURE_SEASON_CHAIN` and `ANIMAL_IDS`. Current names are `POND_CAPITAL_CENTS_PER_ACRE` (`animal-enterprises.ts:28`), `FINGERLING_COST_CENTS` (`:29`), `FISH_FEED_CENTS_PER_FINGERLING` (`:30`), `FISH_GRADE_MULTIPLIER` singular (`:77`), and there is **no** `ANIMAL_IDS` union in `catalog/schemas.ts` (species ids are open strings at `:264,1137`). Fish exclusion is a `catalog/data/animals/animals.json` data fact enforced by `parseAnimalCatalog` (`catalog/animals.ts:17-45`) and `buyLivestock` (`registry-livestock-sales.ts:1114-1129`), not a closed-schema guard.

**Fix.** Add a closed `ANIMAL_IDS` union in `src/farmbench/catalog/schemas.ts` and reference it from `AnimalCatalogSchema.species_id` (`:264,1137`), or update the prompt/lat docs to the actual symbol names; alias the singular/plural grade multiplier name if the public API promises it.

- **Positive regression:** a catalog row with `id:'fish'` fails schema validation; `get_observation` and docs resolve all published symbol names via `findTool`/source references.
- **Negative regression:** an unknown species id still returns `UNKNOWN_SPECIES` from `buyLivestock`; no fish appears in `parseAnimalCatalog` output.
