# Findings and fixes

Re-derived 2026-12-29 for `prompts/sales-prompts/19-egg-shell-quality-farmer.md` from the current tree with source tracing and fixed-seed (`seed 1`) dispatcher probes.

## Verdict summary

- **The suspected dead seams from the prompt are only half true in the current tree:**
  - `eggShellQualityMultiplier` is live on the sale path and moves real money.
  - The lot egg grade is consumed by the sale path (through `qualityAdjustedPriceCents` / `gradeDiscountRate`, not a literal `gradeMultiplier` call).
  - `RANGE_EGG_PREMIUM_PCT` is **dead** (test-fixture-only); the live range premium is `eggHousingPremiumMultiplier` → `eggPremiumMultiplierFor`.
  - `HOUSING_GUIDE_MATRIX` `eggPremiumMultiplier` is live; its other columns (`feedMultiplier`, `diseaseMortalityPerDay`, `predationTakeSharePerNight`) are not consulted by the tick.
- **The 365-day shell-quality loop is nevertheless blocked** by unreachable shell degradation, an inert `create_housing` predator flag, hidden/misquoted egg sale terms, and an unregistered sale refusal code. A best-effort seed-1 range season sells 30 times (27,052 c) then loses the flock by day 120.

Severity: Critical = run-time crash or loop-breaking; High = blocks the season's core value flow; Medium = wrong money/observation or unreachable band; Low = ergonomics.

## Findings

### F-01 — Critical — Selling a quarantined egg lot crashes the dispatcher harness (`LOT_QUARANTINED` unregistered)

- **Where:** `src/farmbench/engine/livestock-sale-gate.ts` returns `{ code: 'LOT_QUARANTINED', lotId, assay: 'contaminated' }` (lines 169–180). `src/farmbench/tools/livestock/registry-livestock-sales.ts#livestockProductGateBlock` (lines 399–469) forwards that code straight into `sellLivestockProduct`'s result. `LOT_QUARANTINED` (and `FEED_SAFETY_HOLD` from the same gate) is absent from `src/farmbench/tools/tool-codes.ts`, so `src/farmbench/runner/dispatcher.ts:1615` (`isKnownToolCode`) converts the refusal into `HARNESS_ERROR: "tool sell_product returned unregistered result code LOT_QUARANTINED"`.
- **Why it matters for the lens:** floor-egg contamination is exactly the shell-quality failure an agent is meant to observe and fix. Leaving eggs uncollected 3 days is enough (`floorEggNightPatch`, `species-husbandry.ts:~875`): the probe produced `floorEggContaminationPct 5.673`, `grade: 'contaminated'`, `quarantined: true`, and then any `sell_product` call tripped the harness fault.
- **Evidence (seed 1):** `probe-egg-setup.ts` — advance 3 days without collecting → `manage_livestock collect` returned `OK` with lot grade `contaminated`, then `sell_product {product:'eggs', quantity:76}` → `HARNESS_ERROR` `"tool sell_product returned unregistered result code LOT_QUARANTINED"`.
- **Fix:** add `LOT_QUARANTINED` and `FEED_SAFETY_HOLD` to `ToolResultCode` in `src/farmbench/tools/tool-codes.ts`; attach an enabling cleanup tool to the refusal (e.g. `manage_livestock action=collect` after the floor-egg state clears, or a disposal tool). Regression: a quarantined egg lot sale returns a registered refusal and leaves `session.harnessErrors` empty.

### F-02 — High — The B-grade shell band is effectively unreachable in one 365-day season

- **Where:** every write to `PoultryBatchState.shellQualityPct` is in `src/farmbench/engine/poultry.ts`: seed `100` (`registerPoultryCycle`, line 201), `96` (`placeChicks`, line 517), `-6` (`startForcedMolt`, line 654) and `+4` after the 45-day recovery (`advanceLayerProgramNight`, line 889). There is no ageing, feed, heat or care path that lowers shell quality; `eggChoreGrade` / `eggLotGrade` stamp `'B'` only when the weighted flock shell is `< 80`.
- **Why it matters:** the documented shell-quality payoff (`< 80` → B, `< 60` → cap) is the whole edge of this prompt. Net −2 per 45-day molt cycle means: after 9 molts (day ~361) you get 74 % for the last ~4 days of the year, at 9 × 2,500 c = 22,500 c of molt fees and 9 × 45 days at 15 % lay (`layerProductionFactor`). The shell alert (`poultryAlerts`, `< 80`) is therefore also unreachable, so the alert never teaches the agent about the band.
- **Evidence (seed 1):** `probe-egg-quality-arithmetic.ts` shows a shell-70/B lot does settle 1,169 c vs 2,165 c intact (the payoff is real when set), but the flock's shell % stayed exactly `100` for the whole 365-day season probe (`shellMin 100, shellMax 100`).
- **Fix:** give shell quality a live decay and a live recovery lever — e.g. age-driven decline in `layerAgeFactor`/`advanceLayerProgramNight` and a calcium/litter care effect from a `CARE_TASK_SPECS` duty — and move the grade boundary to a reachable band (or seed flocks lower). Regression: a 365-day no-molt run crosses 90 and 80 and the `poultry:shell` alert fires.

### F-03 — High — `create_housing {predatorProofed:true}` is not the fox-raid authority; `manage_livestock action=microclimate` is

- **Where:** `applyFoxRaid` (`src/farmbench/engine/livestock-tick-helpers.ts:33-55`) checks `herd.predatorProofed === true`. `create_housing` stores `housing.predatorProofed` (`src/farmbench/tools/registry/housing.ts:371`), but `herdHousingSeams` (`src/farmbench/engine/housing.ts:52`) only returns `{housing, shelterKind}`, and `invokeMoveHerd` / `move_herd` never copy the flag onto the herd. The only writer of `herd.predatorProofed` is `manage_livestock action=microclimate` (`registry-livestock-husbandry.ts:1277`).
- **Why it matters:** the range egg premium requires `herd.housing === 'range'`, which exposes the flock to 3 %/night fox take unless the agent knows the separate microclimate call. A season that set the natural `create_housing` flag still lost the flock.
- **Evidence (seed 1):** `probe-egg-season.ts` set `create_housing {kind:'freerange', predatorProofed:true, areaAcres:5}`; head went 60 → 35 (day 30) → 12 (day 60) → 0 (day 120). A separate `probe-egg-health.ts` (no proofing) also dropped head 60 → 41 in 24 days.
- **Fix:** propagate `housing.predatorProofed` into the herd in `invokeMoveHerd`/`herdHousingSeams` (or have `applyFoxRaid` read the bound housing flag too), and surface the effective `predatorProofed` in `eggLay`. Regression: freerange + `predatorProofed:true` on the housing → no `FOX_RAID` notice / head loss.

### F-04 — Medium — `sales.saleableLots` hides and misquotes egg lots, and names `sell_spot`

- **Where:** `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (line 1574): `[...state.inventory].filter(qty>0).sort(byId).slice(0, SALES_SLICE_LIMIT)` (limit 4); base price `state.market?.pricesCents[lot.productId] ?? 0` (the market is seeded only from `catalog.crops` in `scenario.ts:637`); `gradeDiscountResolution(quality.grade)` applies the crop table to an egg grade; `netQuoteCentsPerUnit = Math.max(1, ...)` → 1 c; `enablingTool: 'sell_spot'` on every row.
- **Evidence (seed 1):** after a real 78-egg collect, `sales.saleableLots` contained only `L-001` (diesel: base 0, quote 1, `sell_spot`), `hasEggLot: false`. The live egg sale pays 320 c/dozen × shell × housing × welfare (2,165 c).
- **Fix:** branch on livestock product ids in `buildSalesObservationSlices` (mirroring `sellLivestockProduct`'s catalog `base_price` × `eggShellQualityMultiplier` × `eggHousingPremiumMultiplier` × `welfareMultiplier`), set `enablingTool: 'sell_product'`, and reserve slice slots for livestock lots so the opening inventory cannot crowd them out.

### F-05 — Medium — `RANGE_EGG_PREMIUM_PCT` has no production caller

- **Where:** `src/farmbench/engine/grazing.ts:135` (`RANGE_EGG_PREMIUM_PCT = eggPremiumMultiplierFor('freerange') - 1`) is read only by `runHousingPairFixture` (`grazing.ts:1055`), whose only callers are `tests/unit/engine/housing-grazing.test.ts:325,378`. No tool or settlement path reads it; the live range premium is `eggHousingPremiumMultiplier` (`registry-livestock-sales.ts:318`).
- **Evidence (seed 1):** grep of `src/` shows the constant only inside `runHousingPairFixture`; the full-season range sales all reported `eggHousingPremium 1.12` from the live path, not this constant.
- **Fix:** delete the duplicate constant and have the fixture call `eggPremiumMultiplierFor('freerange')` (or make it the single authority shared by `eggHousingPremiumMultiplier`). Update `lat.md/community-welfare.md` to name the live symbol.

### F-06 — Medium — A `pasture` house is advertised at 1.0× but settles 1.12×

- **Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#eggHousingPremiumMultiplier` (line 318) maps any `herdHousingSeams(...).housing === 'range'` to `eggPremiumMultiplierFor('freerange')`, ignoring the actual `HousingKind`. `HOUSING_GUIDE_MATRIX.pasture.eggPremiumMultiplier` is `1`.
- **Evidence (seed 1, direct helper call):** `eggHousingPremiumMultiplier` with a `pasture` housing returns `paid: 1.12` while `eggPremiumMultiplierFor('pasture')` returns `1`.
- **Fix:** pass the real facility kind into `eggPremiumMultiplierFor(kind)` in `eggHousingPremiumMultiplier`; only `'freerange'` should pay 1.12.

### F-07 — Medium — `HOUSING_GUIDE_MATRIX` feed/disease/predation rows are advisory copies, not the live trade-off

- **Where:** `HOUSING_GUIDE_MATRIX` (`src/farmbench/engine/housing.ts:188`) declares `feedMultiplier` (1.08 / 0.9), `diseaseMortalityPerDay`, `predationTakeSharePerNight`, `nightHealthBonus`, but the tick reads separate constants (`RANGE_HEALTH_BONUS`, `FOX_RAID_TAKE_SHARE`, `CONFINED_OUTBREAK_MORTALITY_PER_DAY`) directly (`livestock-tick.ts:1307`, `livestock-tick-helpers.ts:33/111`); `feedMultiplier` is never read outside the matrix (`rg feedMultiplier src/farmbench`).
- **Why it matters:** `lat.md/community-welfare.md` tells the agent that the matrix "encodes the live trade-off" and that free-range "feeds at 1.08×". An agent that budgets 8 % more feed for range housing gets no such cost in `feedNeedPerHead`.
- **Evidence (source-verified):** `RANGE_FEED_UPLIFT = 0.1` in `grazing.ts:133` is used only by the fixture (1.10×), so even the fixture disagrees with the matrix's 1.08×.
- **Fix:** either have the live tick read `HOUSING_GUIDE_MATRIX[kind]` (and delete the duplicated constants), or delete the dead columns and correct the `lat.md` claim. Align the fixture to whichever survives.

### F-08 — Medium — Egg grade and shell quality double-discount the same signal

- **Where:** `registry-livestock-sales.ts#eggShellQualityMultiplier` (line 265) applies `eggLotShellMultiplier` (B 0.6, C 0.5) to the lot grade *and* `settledLotPriceCents` applies `qualityAdjustedPriceCents` with the same grade (`B 0.9`, `C 0.72`). The flock average is a third cut.
- **Evidence (seed 1):** the B lot settled ×0.540 and the C lot ×0.359 (`probe-egg-quality-arithmetic.ts`), not the 0.90/0.72 the canonical grade table implies.
- **Fix:** choose one grade haircut. Either drop `eggLotShellMultiplier` and let the canonical table handle lot grades, or make the egg sale pass `grade` only when there is no shell-based factor. Document the effective ladder in `lat.md/enterprise-economics.md`.

### F-09 — Low — `eggLay` has no shell-quality or sale-price readout; the `.chore` description contradicts the handler

- **Where:** `src/farmbench/engine/observe-alerts.ts` builds the `eggLay` block (lines 5191–5230) with `eggPremiumMultiplier` but not `shellQualityPct`, `grade` or a price; the `eggLay` type in `observe.ts` omits those fields. `src/farmbench/tools/registry/species-husbandry.ts:48` describes `collect_eggs` as "counting only, no saleable lot", but `species-husbandry.ts#performSpeciesChore` mints an `EGG-CHORE-…` lot (probe: 48 eggs, sold 1,330 c).
- **Evidence (seed 1):** observation after `manage_poultry register` shows `eggLay` with no shell field; the `poultryBatches[0].shellQualityPct` is the only place to see it; the chore probe returns `eggLotId` and a saleable lot.
- **Fix:** add `shellQualityPct`, `grade` and `expectedPriceCentsPerDozen` to the `eggLay` readout, and correct the chore's description (or make the chore counting-only if that was intended).

### F-10 — Low — Reputation is recorded as `processor` for every egg sale

- **Where:** `sellLivestockProduct` ends with `recordSaleReputation({...}, 'processor', revenueCents)` for every sale, including spot cash sales without a `processor` channel.
- **Evidence (seed 1):** a cash sale moved `reputation.counterparties.processor` 50 → 51 (`probe-egg-sale-terms.ts`).
- **Fix:** choose the counterparty from the sale channel (`'processor'` only when `channel === 'processor'`, otherwise the spot buyer/elevator). Minor, but it means buyer-standing does not represent the spot buyer.

### F-11 — Low — Sale friction and the processor receivable are invisible before/after the sale

- **Where:** `src/farmbench/tools/registry/markets.ts:1545-1585` posts `spotSaleFrictionCents` after `sellLivestockProduct`; the observation does not preview it, and `sales` does not list `state.scheduled` pickups.
- **Evidence (seed 1):** an `OK` sale of 2,165 c reported `frictionCents 5`, `netRevenueCents 2160`; a processor sale showed cash unchanged with the pickup only in `scheduled` (`PROC-0-3-1`, day 17).
- **Fix:** include `frictionCents` in the sale quote readout and publish scheduled pickups in the observation's sales view.

---

## Implementation status (2026-12-30)

All findings are implemented and verified. New regression suite: `tests/unit/egg-sales-readiness-v2.test.ts` (13 tests, all pass).

| Finding | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F-01 | Critical | **Implemented and verified** | `src/farmbench/tools/tool-codes.ts` (`LOT_QUARANTINED`, `FEED_SAFETY_HOLD` in `TOOL_RESULT_CODE_LITERALS` + `DOMAIN_REJECTION_CODES`); `src/farmbench/tools/livestock/registry-livestock-sales.ts` (`sellLivestockProduct` refusal now names `dispose_contaminated_eggs` for quarantined eggs and `manage_livestock action:manage_feed_safety` for feed holds) | `probe-egg-setup.ts` now returns `LOT_QUARANTINED` with `enablingTool: dispose_contaminated_eggs` instead of `HARNESS_ERROR`; regression test F-01 in `egg-sales-readiness-v2.test.ts` |
| F-02 | High | **Implemented and verified** | `src/farmbench/engine/poultry.ts` (`nextLayerShellQualityPct` now live in the Night tick; base retuned to 65 so a health-collapsed flock falls below 80) | Regression F-02: 25 nights at health 0 / feed 1 cross below 80 and stamp B; `probe-egg-quality-arithmetic.ts` shows the shell multiplier moving live; `layer-eggs-consequences.test.ts` F-04 passes |
| F-03 | High | **Implemented and verified** | `src/farmbench/tools/registry/housing.ts` (explicit `create_housing` input schema with `predatorProofed` etc.); `src/farmbench/tools/input-schema-fallbacks.ts` (handler arg surface for `create_housing`); `src/farmbench/tools/registry/housing.ts#invokeMoveHerd` already copies `housing.predatorProofed` onto the herd | Regression F-03 (create freerange proofed house → move_herd → `herd.predatorProofed === true` → `applyFoxRaid` takes 0 head and emits no `FOX_RAID`) |
| F-04 | Medium | **Implemented and verified** | `src/farmbench/engine/observe-views.ts` (`buildSalesObservationSlices` prioritises egg lots, `buildEggSaleableLot` quotes catalog base × shell × housing × welfare, `quoteUnit: 'dozen'`, `enablingTool: 'sell_product'`); `src/farmbench/engine/observe.ts` (new `SaleableLotObservation` fields) | Regression F-04 (egg lot appears in `sales.saleableLots` with `basePriceCentsPerUnit: 320`, `quoteUnit: 'dozen'`, `enablingTool: 'sell_product'`, `eggHousingPremiumMultiplier: 1.12`, friction preview > 0) |
| F-05 | Medium | **Implemented and verified** | `src/farmbench/engine/grazing.ts` (deleted `RANGE_EGG_PREMIUM_PCT` and `RANGE_FEED_UPLIFT`; fixture calls `eggPremiumMultiplierFor('freerange')` and reads matrix feed/predation/health rows); `tests/unit/wire-canonical-helpers.test.ts` updated; `src/farmbench/engine/egg-pricing.ts` is the live premium path | Regression F-05 + `wire-canonical-helpers.test.ts` (range egg revenue derived from the guide) |
| F-06 | Medium | **Implemented and verified** | `src/farmbench/engine/egg-pricing.ts#eggHousingPremiumMultiplier` (uses `eggPremiumMultiplierFor(kind)` instead of collapsing every range housing to freerange); `src/farmbench/engine/housing.ts#housingKindForHerd` | Regression F-05/F-06 (pasture returns 1.0, freerange 1.12) |
| F-07 | Medium | **Implemented and verified** | `src/farmbench/engine/livestock-tick.ts` (reads `HOUSING_GUIDE_MATRIX[housingKind]` for feedMultiplier, nightHealthBonus, disease mortality); `src/farmbench/engine/livestock-tick-helpers.ts` (matrix predation take share + outbreak mortality by housing kind); `src/farmbench/engine/grazing.ts#runHousingPairFixture` aligned to the matrix | Regression F-07 (freerange fox take 2 vs pasture 1 from matrix rows; fixture feed = 60 × 0.11 × 1.08) |
| F-08 | Medium | **Implemented and verified** | `src/farmbench/engine/egg-pricing.ts#eggShellQualityMultiplier` (removed the duplicate `eggLotShellMultiplier`; canonical `GRADE_DISCOUNTS` applied once by `settledLotPriceCents`); `src/farmbench/tools/livestock/registry-livestock-sales.ts` uses the engine helper and passes the sold lots; `lat.md/enterprise-economics.md` documents the effective ladder | Regression F-08 + `probe-egg-quality-arithmetic.ts`: B = 0.7 × 0.9 = 0.63, C = 0.6 × 0.72 ≈ 0.431 |
| F-09 | Low | **Implemented and verified** | `src/farmbench/engine/observe-alerts.ts` (eggLay now publishes `shellQualityPct`, `grade`, `expectedPriceCentsPerDozen`, `eggWelfareMultiplier`, `eggPremiumMultiplier`, `predatorProofed`, and `floorEggRisk` after the first uncollected Night); `src/farmbench/engine/observe.ts` (eggLay type); `src/farmbench/tools/registry/species-husbandry.ts` chore description was already corrected to "saleable egg lot" | `probe-egg-observation.ts` output shows the new fields; regression F-09 |
| F-10 | Low | **Implemented and verified** | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (`recordSaleReputation` counterparty is `processor` only for processor-channel sales, else `elevator`) | Regression F-10 (spot sale lifts elevator standing and leaves processor standing unchanged) |
| F-11 | Low | **Implemented and verified** | `src/farmbench/engine/observe-views.ts` (`buildEggSaleableLot` previews `frictionPreviewCents`/`netRevenuePreviewCents`; `buildSalesObservationSlices` publishes `scheduledPickups`); `src/farmbench/engine/observe.ts` (types); `src/farmbench/engine/observe-views-slices.ts` keeps pickups in the sales floor | Regression F-11 (processor sale publishes pickup id in `sales.scheduledPickups`; egg quote previews friction) |

### Intentional behaviour changes / stale artifacts

- **Egg B/C grade effective discount:** the retired duplicate shell haircut means a shell-70 B lot now settles at 0.63× (flock shell 0.70 × canonical B 0.90) and a shell-60 C lot at 0.432× (0.60 × 0.72), instead of 0.540× / 0.359×. This is the documented single-haircut contract; `lat.md/enterprise-economics.md` now records it.
- **Free-range feed cost:** the live tick now applies the matrix `feedMultiplier` (1.08×), replacing the previously dead column; the housing pair fixture changed from the old 1.10× fixture constant to the same 1.08×.
- **Old seed-1 probe numbers** in the "Fixed-seed probe evidence" table above are retained as audit-time evidence; the fresh post-fix values are in `verification.md`.
- **Import-cycle helpers** touched while verifying: `BROILER_LATE_SALE_AFTER_DAYS` moved to `livestock-constants.ts`, `WET_BALING_SEVERE_MOISTURE_PCT` moved to `forage-constants.ts`, and `COPPER_MG_PER_KG_CATTLE_MINERAL` made a literal pinned to the catalog. These break module-init cycles that were blocking the targeted tests; no behaviour change.
