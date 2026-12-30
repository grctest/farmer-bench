# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree with fixed seed `1`. Evidence classes: `source-verified` (file/symbol + live-caller chain) and `runtime-probed` (fixed-seed dispatcher/engine runs).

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
