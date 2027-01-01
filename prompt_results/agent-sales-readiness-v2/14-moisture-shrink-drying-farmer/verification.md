# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree with fixed seed `1`. Evidence classes: `source-verified` (file/symbol + live-caller chain) and `runtime-probed` (fixed-seed dispatcher/engine runs).

> **Post-fix update (2026-12-30):** the 2026-12-28 transcripts below are the original pre-fix baseline and are superseded by "Post-fix verification" at the end of this file for every finding that was implemented.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Live caller chain |
|---|---|---|---|---|
| `src/farmbench/engine/elevator.ts#elevatorScaleShrink` | yes | yes | yes | `community.ts:736,1101`; `marketing-contracts.ts:1379,1389`; `market-system.ts:1843`; `wetLotSettlementAdjustment` duplicates the same math for spot/elevator |
| `src/farmbench/engine/elevator.ts#elevatorDryingFeeCents` | yes | yes | yes | `community.ts:747,1112`; `marketing-contracts.ts:1406`; `elevator.ts:602` (`elevatorBuyerAlternatives`); spot/elevator use `wetLotSettlementAdjustment` |
| `src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying` | yes | yes | yes | `drying.ts:945,2511`; `storage.ts:1408,1684`; `automation-effects.ts:694,750` |
| `src/farmbench/engine/drying.ts#estimateDrying` | yes | yes | yes | `storage.ts:2408` (`manage_storage estimate`); `observe-views-slices.ts:621` (storage slice); `drying.ts:888` (`dryGrainLot`) |
| `src/farmbench/engine/harvest.ts#moistureDiscountCents` | yes | yes | yes | only `harvest.ts:1049` in `moistureSettlementPreview`; preview read at `observe-views.ts:1665` and `logistics.ts:2046` (no ledger) |
| `src/farmbench/engine/harvest.ts#drydownMoisture` | yes | yes | yes | only `harvest.ts:1054` in `moistureSettlementPreview`, always with default 0 days |
| `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture` | yes | yes | yes | `crop-completion-harvest.ts:832`; `crop-zone-commit.ts:424`; `observe-views.ts:4321` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | dispatcher `get_observation`; includes `sales` and `storage` |
| `src/farmbench/engine/market-sale-paths.ts#wetLotSettlementAdjustment` | yes | yes | yes | `markets-tool-sell-spot.ts:550`; `logistics.ts:1793`; `market-channels.ts:1488`; `advanced-systems.ts:859` |
| `src/farmbench/engine/elevator.ts#buildSettlementTicket` | yes | yes | yes | `logistics.ts:946` (matrix preview) and `#2128` (settle_elevator); `community.ts:755,1120`; `elevator.ts:265,1316` |
| `src/farmbench/engine/crop-completion-harvest.ts` | yes | n/a | n/a | harvest lot `moisturePct` at line 1526; grade at 1541 |
| `src/farmbench/engine/observe-views-slices.ts#grainStorageView` | yes | yes | yes | `observe-views.ts:7972` → `buildObservation` |

## `lat.md` references used

- `lat.md/enterprise-economics.md#Chains and sale paths` — `settledLotPriceCents`, `qualityAdjustedPriceCents` and `GRADE_DISCOUNTS`.
- `lat.md/catalog-domains.md#Operations catalogs` — grain-handling catalog, `elevatorSettlementCents` as legacy advisory.
- `lat.md/crops.md#Harvest grading and settlement` — drydown, grade, moisture discount and lot mint.
- `lat.md/crop-operations.md#Hauling and storage` — drying, scale tickets and the settlement ticket.
- `lat.md/crop-operations.md#Valuation and moisture` — harvest moisture and drydown.
- `lat.md/marketing-channels.md#Elevator and freight` — `buildSettlementTicket` and the live quote path.
- `lat.md/scoring.md` — inventory bucket uses `lot.valueCents`.

## Runtime probe transcripts (fixed seed `1`)

Probes were run with `bun` from the current tree. Scripts live under `/tmp` (`/tmp/moisture-probe.ts`, `/tmp/scenario-probe.ts`, `/tmp/time-probe.ts`) and were not added to the repository.

### `bun /tmp/moisture-probe.ts` — helpers

- `moistureDiscountCents(460,20,15.5,0.02)` = **41**; `drydownMoisture(20,0)` = 20; `drydownMoisture(20,5,0.5)` = 17.5.
- `moistureSettlementPreview(460,20)` = `{ moistureDiscountCents: 41, projectedMoisturePct: 20 }`.
- `elevatorScaleShrink(1000,20,15,1.35)` = `{ paidQuantityBu: 932.5, shrinkQuantityBu: 67.5, shrinkPct: 6.75 }`.
- `elevatorDryingFeeCents(1000,20,15,6)` = **30,000**.
- `grainGradeAfterDrying('high moisture', 13, undefined)` = **"US No. 2"**; with safe max 15 = **"US No. 1"**.
- `estimateDrying(1000,20,13,8)` = `{ outputQuantityBu: 919.5402..., shrinkBushels: 80.4597..., costCents: 8,000, fuelGallons: 140 }`.

### Orientation

- Starter inventory: `L-001` diesel (L), `L-002` layer-ration (kg), `L-003` straw-bedding (kg), `L-004` spare-parts (lot).
- Appended `L-CORN-WET` (1,000 bu, 20%): `get_observation` `sales.saleableLots` count 1, ids `["L-001"]`; injected row **null**; `storage.drying` row present for `L-CORN-WET`: `outputQuantityBu: 919.5`, `shrinkBushels: 80.5`, `fuelGallons: 140`, `fuelCostCents: 70,119`, `costCents: 6,000`, `targetMoisturePct: 13`.
- Solo wet lot (inventory replaced): sale row shows `moisturePct: 20`, `grade: "high moisture"`, `gradeDiscountRate: 0.12`, `netQuoteCentsPerUnit: 405`, `safeStorageMoistureMinPct: 13`, `safeStorageMoistureMaxPct: 15`, `moistureDiscountCents: 41`, `projectedMoisturePct: 20`, `enablingTool: "sell_spot"`.

### `get_elevator_matrix` vs `settle_elevator` (20% corn, 1,000 bu)

- Matrix ranked destinations: `coop_contract` net 437,446c, `spot_elevator` net 423,340c; matrix `settlementCents` 439,000c (ranked e2e), ticket gross 469,000c, drying_charge −30,000c, **no shrink, no grade**.
- Matrix `dest=spot_elevator`: realized price 460c, settlement **430,000c**.
- Live `settle_elevator dest=spot_elevator`: **347,663c**; `shrinkQuantityBu: 67.5`, `dryingFeeCents: 30,000`, ticket lines `gross 429,137`, `drying_charge -30,000`, `grade_discount -51,474`.
- Live `settle_elevator dest=coop_contract`: **355,123c**; ticket `gross 437,604`, drying −30,000, grade −52,481.
- Variance: matrix overstates by **82,337c** (spot) and **83,877c** (co-op).

### Wet `sell_spot`

- `OK`; `priceCentsPerUnit: 460`, `effectivePriceCentsPerUnit: 405`, `paidQuantity: 932.5`, `grossQuantity: 1000`, `scaleShrinkQuantity: 67.5`, `scaleShrinkPct: 6.75`, `dryingFeeCents: 30,000`, `dryingFeeStatus: "charged"`.
- `grossRevenueCents: 377,663`; `revenueCents: 347,663`; `frictionCents: 884`; `netRevenueCents: 346,779`; cash delta **346,779c**.
- Caller price tests: `priceCentsPerUnit: 999999` → `INVALID_SALE`, `rejectionCode: CALLER_PRICING_IGNORED`, `ignoredArgs: ["priceCentsPerUnit"]`, cash 0; `settle_elevator priceCentsPerBu: 999999` → `OK`, `ignoredArgs: ["priceCentsPerBu"]`, settlement unchanged; `sell_spot priceCentsPerBu: 999999` → `OK`, cash unchanged, but no `ignoredArgs` (alias not declared in `IGNORED_SALE_PRICE_ARGS`).

### Dry-versus-wet routes

- Dry to 13%: `dry_batch` → `costCents: 6,000`, `fuelCostCents: 70,119`, `shrinkBushels: 80.46`, `quantityBu: 920`, moisture 13, grade `"US No. 2"`, cash −76,119c; then `sell_spot` +413,883c; **net +337,764c**.
- Dry to 15%: `dry_batch` → cost 6,000 + fuel 51,165 = cash −57,165c; 941 bu, moisture 15, grade `"US No. 2"`; `sell_spot` +423,330c → **net +366,165c**; `settle_elevator` 424,391c → **net +367,226c**.
- Wet `sell_spot` baseline: 346,779c; wet `settle_elevator`: 347,663c.

### `grade_moisture_settlement` scenario (`bun /tmp/scenario-probe.ts`)

- `outcome: "completed"`, `ledgerBalanced: true`, `toolCodes: [{ tool: "settle_elevator", code: "OK" }]`, `targetValueFlowCents: 43,891`.
- `openingNavCents: 22,228,500`, `terminalNavCents: 22,186,835`, `profitCents: -41,665`.
- `pulse_grain_sale` (control): `targetValueFlowCents: 46,000`, `ledgerBalanced: true`.

### NAV probe

- 20% corn, 1,000 bu, book 460,000c: wet `settle_elevator` cash +347,663c, NAV delta **−112,158c**; dry-to-15 + `sell_spot` cash +366,165c, NAV delta **−93,685c**.

### Time probe (`bun /tmp/time-probe.ts`)

- One `end_phase` call: `OK`, clock advanced to `day 1 afternoon`, elapsed **5,998 ms**. A 1,460-phase year is therefore >2.4 h; the full 365-day season was not run.

## Blockers

- Full 365-day fixed-seed dispatcher season not completed (see time probe). No live model provider was called.
- Some probes inject synthetic lots at day 300 and place them directly at the elevator to isolate settlement; full haul-freight and delivery-window costs are not included.

## Environment / configuration

- Seed: `1`.
- Probes used `createRun`/`createSession`/`invokeTool` (`src/farmbench/engine/facade.ts`, `src/farmbench/runner/dispatcher.ts`), `runSalesMechanicScenario` (`src/farmbench/runner/scripted.ts`), and pure helpers from `elevator.ts`, `harvest.ts`, `drying.ts`, `crop-quality.ts`, `crop-completion.ts`.
- No `src/`, test, catalog, config or `lat.md/` changes were made; `prior/` and `probes/` were left untouched.

## Post-fix verification (2026-12-30, fixed seed `1`)

### Commands run and results

| Command | Result |
|---|---|
| `bun test tests/unit/engine/moisture-shrink-drying-settlement.test.ts` | **7 pass, 0 fail** — new regression suite covering F-01, F-03, F-04, F-05, F-06, F-07, F-08, F-09, F-10, F-13. |
| `bun test tests/unit/engine/p0-grain-quality-integrity.test.ts tests/unit/engine/p0-observation-exposure.test.ts tests/unit/engine/crop-protection-harvest-settlement.test.ts tests/unit/engine/enh-drying-batch-queue.test.ts` | **53 pass, 1 fail** — the single failure is a pre-existing, unrelated `cullClass: open_cow` vs `dairy_cow` expectation in `p0-observation-exposure.test.ts` (no cull code touched). |
| `bun test tests/unit/engine/sales-grade-haircut-readiness.test.ts tests/unit/contractmarket-fixes-settlement-ticket.test.ts tests/unit/entity-readiness/workers-cooperative-representative.test.ts tests/unit/engine/enh-storage-quality-cascade.test.ts tests/unit/engine/enh-storage-quality-outlets.test.ts` | **46 pass, 6 fail** — the 6 failures are pre-existing cooperative-representative premium/slot/capital-call issues unrelated to this report's changes; the ticket/shrink test passes. |
| `bunx biome check src/farmbench/engine/... src/farmbench/tools/registry/... tests/unit/engine/moisture-shrink-drying-settlement.test.ts` | **0 errors** (9 pre-existing warnings, 1 info). |
| `bun run types` | Did not complete within the environment budget (multiple runs produced no diagnostics and stayed active past 3 minutes; process disappeared without output). Not claimed as passing; the touched code is exercised by the Bun test suites above. |
| `bunx lat check` | **238 pre-existing repo-wide errors remain** (missing test sections elsewhere + two broken `crops.md` links at lines 53/61); **no errors from the edited `Harvest grading and settlement` section, `marketing-channels.md`, or the new `Moisture shrink and drying settlement` test spec**. |
| `bun /tmp/moisture-shrink-verify.ts` | Post-fix helper/orientation/matrix/settlement/dry-route probe (transcript below). |
| `bun /tmp/time-probe.ts` and `bun /tmp/time-probe2.ts` | `endPhase ms 9561` cold; 10,393 / 5,803 / 5,624 / 5,949 ms warm → F-12 blocked. |

### Post-fix probe transcript (`bun /tmp/moisture-shrink-verify.ts`)

- Helpers:
  - `moistureDiscountCents(460,20,15)` = **46**
  - `moistureSettlementPreview(460,20,15,3,0.65)` = `{ moistureDiscountCents: 46, projectedMoisturePct: 18.1 }`
  - `drydownMoisture(20,3,0.65)` = 18.1; `FIELD_DRYDOWN_FORECAST_DAYS` = 3
  - `elevatorScaleShrink(1000,20,15,1.35)` = `paidQuantityBu 932.5`, `shrinkQuantityBu 67.5`, `shrinkPct 6.75`
  - `elevatorDryingFeeCents(1000,20,15,6)` = 30,000
  - `grainGradeAfterDrying('high moisture', 13/14/15, 15)` = `US No. 1` (all three); no band at 13 = `US No. 2`
- Orientation (`get_observation` with starter 4 lots + `L-CORN-WET`):
  - `saleableLotIds: ["L-CORN-WET","L-001","L-002","L-003"]`, `saleableLotsDropped: 1`
  - wet row: `moisturePct 20`, `moistureDiscountCents 46`, `moistureDiscountAdvisory true`, `projectedMoisturePct 18.1`, `grossQuantityBu 1000`, `paidQuantityBu 932.5`, `scaleShrinkPct 6.75`, `scaleShrinkQuantityBu 67.5`, `dryingFeeCents 30000`, `settlementPreviewCents 347663`, `wetBookValueOverstatementCents 112337`
  - storage drying: `targetMoisturePct 15`, `costCents 6000`, `dryerFeeCents 6000`, `fuelCostCents 51165`, `totalCostCents 57165`; `safeMinScenario.totalCostCents 76119`, `safeMaxScenario.totalCostCents 57165`
- `get_elevator_matrix` vs `settle_elevator`:
  - spot: matrix 347,663 = settle 347,663 = cash delta 347,663; ticket `gross 460,000`, `moisture_shrink -31,050`, `drying_charge -30,000`, `grade_discount -51,287`
  - co-op: matrix 355,123 = settle 355,123 = cash delta 355,123; ticket `gross 469,000`, `moisture_shrink -31,657`, `drying_charge -30,000`, `grade_discount -52,220`
  - settlement response now uses `advisoryMoistureDiscountPreviewCents` (46 spot / 47 co-op) and `projectedMoisturePctAfterDrydown 18.1`
- Dry vs wet routes:
  - wet spot net **346,779c**; wet settle net **347,663c**
  - default `dry_batch` (15%) → grade `US No. 1`, dry cash −57,165c, `totalCostCents 57,165`; dry+sell net **374,613c**; dry+settle net **375,695c**
  - explicit dry to 13% → grade `US No. 1`, dry cash −76,119c; dry+sell net **346,023c**
- `sell_spot` with `priceCentsPerBu: 999999` → `INVALID_SALE` with `rejectionCode: CALLER_PRICING_IGNORED`, `ignoredArgs: ["priceCentsPerBu"]`.

### Blockers

- **F-12 (full-year dispatcher season):** still blocked by runtime cost. One `end_phase` measured 9,561 ms cold and 5,624–5,949 ms warm; 1,460 phases ≈ 2.3–3.9 hours. The targeted fixed-seed probes above and the existing one-day `grade_moisture_settlement` scenario remain the evidence.
- **Pre-existing unrelated test failures:** `p0-observation-exposure.test.ts` cull class and `workers-cooperative-representative.test.ts` premium/slot/capital-call cases were failing before this pass and are outside the moisture-shrink-drying scope.

### Environment / configuration

- Seed: `1`; `bun` 1.5.0; no live model provider invoked.
- Probe scripts live under `/tmp` (`/tmp/moisture-shrink-verify.ts`, `/tmp/time-probe.ts`, `/tmp/time-probe2.ts`) and were not added to the repository.
