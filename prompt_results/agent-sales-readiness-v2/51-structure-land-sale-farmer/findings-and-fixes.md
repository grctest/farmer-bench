# Findings and fixes — structure-land-sale farmer (v2)

Original v2 audit of structure and land realization against current source. Every section-4 symbol was opened and its callers traced across `src/` and `tests/`; dispatcher registration, engine quotes, ledger settlement, NAV folding, observation slices and the committed sales-mechanic scenario were checked. The intended `--seed 1` probe could not run (EIO on `bun`/`cli.ts`), so no probe result is claimed; profit evidence comes from `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | Medium-High | `structure_land_sale` runtime scenario never calls `sell_structure`; no committed cash/NAV evidence for structure realization. | 2, 8 |
| F-02 | Medium-High | The `sell_structure` opportunity advertises `tool: 'sell_land'`, so an agent following observation calls the wrong tool. | 1, 2 |
| F-03 | Medium | `get_structure_status` still advertises only `repair_structure`; no sale affordance or quote. | 1, 2 |
| F-04 | Medium | Observation sales slice caps structures at 4 of the 6 starting assets and publishes no sale-blocked reason. | 1 |
| F-05 | Medium | Land sale quote is static recorded book value; the committed land sale loses 100,000c NAV to 2% closing. | 3, 5, 8 |
| F-06 | Medium | `sell_land` leaves structures on a sold parcel and does not rebind/cancel field-bound work orders. | 3, 7 |
| F-07 | Low | `sell_structure` handler accepts a non-schema `transportCents` that silently reduces proceeds. | 7 |
| F-08 | Low | Top-level seed-1 reference is unprofitable and excludes all land/structure activity; docs quote stale profit numbers. | 8 |
| F-09 | Info (works) | `sell_structure` exists with engine quote, work-order/inventory guard, balanced ledger and caller-price rejection; `sell_land` likewise. | 2–7 |
| F-10 | Info (Low) | Fixed-seed probe unreproducible under EIO; no runtime result fabricated. | 8 |

---

## F-01 — Medium-High — no runtime evidence for structure sale

- **Evidence:** `SALES_MECHANIC_SCENARIOS` (`src/farmbench/runner/scripted.ts:45-58`) and `SALES_MECHANIC_SPECS.structure_land_sale` (`:1156-1176`) run exactly one step: `{ tool: 'sell_land', args: () => ({ parcelId: 'p7-owned-parcel' }) }`. `runSalesMechanicScenario` (`:1230-1282`) invokes tools through `invokeTool`, so the land path is real, but `sell_structure` is never called. The committed baseline's `structure_land_sale` `toolCodes` contains only `sell_land`. [[lat.md/validity-evidence#Baselines]]
- **Effect:** the persona's defining action — converting the 6,500,000c structures bucket to cash — is source-verified but has no fixed-seed dispatcher proof, no target-value-flow measurement and no counterfactual.
- **Fix:** add a `sell_structure` step to the `structure_land_sale` spec with `structureId` drawn from `state.structures[0]?.id`; publish its `proceedsCents`, `bookValueCents`, `gainCents/lossCents` and NAV delta in the baseline; add a hold-vs-sell counterfactual asserting higher cash and a lower structures bucket.

## F-02 — Medium-High — profit opportunity points at the wrong tool

- **Evidence:** `PROFIT_OPPORTUNITIES` entry `sell_structure` is labelled "Sell owned land or a fixed asset at the engine basis quote" but sets `tool: 'sell_land'` (`src/farmbench/engine/profit-opportunities.ts:314-319`). Availability checks owned parcels **or** structures with resale value (`:465-471`) and relevance is 27/22 (`:651-654`). `buildObservation` maps each opportunity's `tool` to `enablingTool` (`src/farmbench/engine/observe.ts:1240-1248`). [[lat.md/tools#Observations]]
- **Effect:** a structure-only farm is nudged to call `sell_land`, which rejects with `UNKNOWN_PARCEL`/`VALIDATION_ERROR`; the real `sell_structure` tool is never suggested.
- **Fix:** split into two entries — `sell_land` (`tool: 'sell_land'`, requires an owned parcel) and `sell_structure` (`tool: 'sell_structure'`, requires a resale-bearing structure and no work-order/inventory binding) — and assert in a test that each `enablingTool` resolves to a registered tool name.

## F-03 — Medium — structure status offers only repair

- **Evidence:** `get_structure_status` returns each structure with `enablingTool: 'repair_structure'` (`src/farmbench/tools/registry/infrastructure.ts:222-245`, sale affordance absent at `:243`) even though `sell_structure` is registered (`src/farmbench/tools/registry.ts:82,121`). The `sales.assetSales.structures` slice likewise points at `get_structure_status` rather than the sale tool (`src/farmbench/engine/observe-views.ts:805-813`).
- **Effect:** the read path directs spend on maintenance without offering realization, so an agent may never discover the asset can be sold.
- **Fix:** add `saleQuoteCents`, `saleBlockedReason` and a second `enablingTool: 'sell_structure'` to `get_structure_status`, and set the observation slice's `enablingTool` to `sell_structure`.

## F-04 — Medium — observation truncates structures and hides block reasons

- **Evidence:** `SALES_SLICE_LIMIT = 4` (`src/farmbench/engine/observe-views.ts:206`) is applied to the structures slice (`:805-807`); the canonical opening has six structures (`src/farmbench/engine/scenario.ts:59-108`). The parcel slice exposes quote/basis/netCash and `enablingTool: 'sell_land'` (`:781-804`) but no `saleBlockedReason`/growing-crop field. [[lat.md/tools#Observations]]
- **Effect:** two starting structures are invisible to an agent relying on one observation; a blocked parcel is discoverable only by an explicit failing `sell_land` call.
- **Fix:** raise or make explicit a structure sale slice that covers all assets (or surfaces a count and "show more" cursor), and add `saleBlockedReason`, `standStage` and the recovery `enablingTool` to each parcel row.

## F-05 — Medium — land quote is book value; sale is NAV-negative

- **Evidence:** `parcelSaleQuoteCents` returns `marketValueCents` when present (`src/farmbench/engine/parcel-transfers.ts:80-89`), and `buy_land` records `marketValueCents = totalCents` (price + 2% closing, `src/farmbench/tools/registry/leases.ts:251-252,302`). `sell_land` nets another 2% via `parcelSaleNetCashCents` (`leases.ts:458-459,467-475`). The committed `structure_land_sale` scenario sells a parcel marked 5,000,000 for 4,900,000 cash, with opening/terminal NAV 26,134,000/26,034,000 and profit −100,000.
- **Effect:** the "engine quote" is a static purchase-cost mark, not a land market price; correctly playing the sale loses NAV exactly equal to closing costs, and there is no land revaluation path to anticipate a gain.
- **Fix:** derive a documented engine land quote (catalog value band or calibrated land-value index) with an auditable basis, book closing costs against a corresponding NAV adjustment, and publish a hold-vs-sell NAV counterfactual.

## F-06 — Medium — parcel sale strands structures and work orders

- **Evidence:** successful `sell_land` filters only `land.parcels` and `fields` (`src/farmbench/tools/registry/leases.ts:500-505`); `state.structures` is untouched, and the sale is an immediate mutation with no work-order rebinding/cancellation (`:492-527`).
- **Effect:** selling a parcel can leave structures recorded on land the farm no longer owns, and work orders/field-bound storage on the removed fields are not cancelled or rebound.
- **Fix:** define and document structure-on-sale policy (atomically route tied structures through `sell_structure` or reject sale while tied), and cancel/rebind work orders whose `fieldId` belongs to the removed parcel with an invariant test.

## F-07 — Low — non-schema `transportCents` reduces proceeds

- **Evidence:** `sell_structure` passes `numberArg(input, 'transportCents', 0)` into `auctionSettlement` (`src/farmbench/tools/registry/structures.ts:106-109`), reducing `netCents`. `transportCents` is not in the generated `sell_structure` schema (`src/farmbench/tools/input-schema-fallbacks.json`, `tools.sell_structure` = `['action','structureId']` plus `COMMON_TOOL_ARG_KEYS`, which does not contain it), though it is a known dispatcher arg key.
- **Effect:** a caller bypassing the provider schema can silently lower its own cash proceeds; engine-price authority is not strictly one-source for this tool.
- **Fix:** drop `transportCents` from the handler or add it to `IGNORED_STRUCTURE_PRICE_ARGS` and the data echo; if intended, publish it in the schema and document it as a caller-borne cost.

## F-08 — Low — reference profitability and doc drift

- **Evidence:** `docs/reference/scripted-year-baseline.json` records seed-1 profit −470,673 (`profitable:false`) and seeds 2/3 +883,993/+1,511,275, while `README.md:3` and [[lat.md/validity-evidence#Baselines]] quote −478,835 / +945,707 / +1,469,650. No top-level reference field covers land or structure sales. [[lat.md/validity#Calibration and performance]]
- **Effect:** an agent cannot use published prose to set profit expectations, and the profitable seeds are crop-driven.
- **Fix:** regenerate the prose from the committed JSON (or link it directly) and state that the top-level year excludes land/structure realization.

## F-09 — Info (verified working, no fix required)

- `sell_structure` (`src/farmbench/tools/registry/structures.ts:59-195`) is registered once (`src/farmbench/tools/registry.ts:82,121`), derives gross from `fullResaleValueCents ?? resaleValueCents` scaled by condition (`:44-56`), rejects work-order/inventory-bound structures (`:21-42,90-101`), ignores price-like caller args (`:9-19,102-104`), removes the structure and posts a balanced cash/structures/gain-or-loss ledger (`:117-176`).
- `sell_land` (`src/farmbench/tools/registry/leases.ts:335-529`) is registered (`registry.ts:154`), uses `parcelSaleQuoteCents`/`parcelCostBasisCents` (`:424-442`), computes the posted gain through `parcelCapitalGainCents` (`:454-457,481-489`), charges sale closing costs through `parcelClosingCostsCents` (`:458,472-475`), and explicitly ignores `salePriceCents`/`costBasisCents` with a `callerPricing` status in result data (`:374-382,508-525`).
- The growing-crop block is explicit and pre-ledger (`leases.ts:383-410`) and no longer sticky for failed/perennial stands (`standBlocksLandSale`, `:82-87`). Harvest/cover/terminate clear `cropStand` (`src/farmbench/engine/crop-completion.ts`), and the rejection carries `terminate_crop`/`harvest_field` affordances.
- `collectRawSums` structures sum plus the condition write-down feed both NAV bases (`src/farmbench/engine/scoring.ts:273-282,388-391,538,562`). [[lat.md/scoring#NAV and outcomes]]

## F-10 — Info (Low) — probe limitation

- **Evidence:** three attempts to run `bun run farmbench run --driver scripted_farm_year --seed 1` failed with `EIO reading ".../src/farmbench/cli.ts"`, `Script not found "farmbench"` and `Input/output error` on `node_modules/.bin/bun` itself. No result was fabricated; the committed baseline is the reproducibility source.
- **Effect:** conclusions about structure/land settlement are source- and artifact-verified, not probe-verified in this run.
- **Fix:** re-run the fixed-seed and `runSalesMechanicScenario('structure_land_sale', '1')` on stable local storage with a pinned Bun path.

## Resolved since v1

- **No dedicated structure-sale tool (v1 F-01):** now `sell_structure` at `src/farmbench/tools/registry/structures.ts:59-195`, registered at `src/farmbench/tools/registry.ts:82,121`; engine quote at `structures.ts:44-56` with caller-price rejection at `:9-19,102-104`.
- **Caller-supplied land price/basis mint (v1 F-02):** `sell_land` now ignores both and uses `parcelSaleQuoteCents`/`parcelCostBasisCents` (`src/farmbench/tools/registry/leases.ts:374-382,424-442,519-523`).
- **Gain memo-only / no sale closing costs (v1 F-03):** `parcelCapitalGainCents` is the posted `other_income` (`leases.ts:454-457,481-489`) and `parcelClosingCostsCents(salePriceCents)` debits `professional_fees` (`:458,472-475`).
- **No land observation / no sell opportunity (v1 F-04, F-07):** `sales.assetSales` with quote/basis/net cash and `enablingTool: 'sell_land'` (`src/farmbench/engine/observe-views.ts:781-804`) plus the `sell_structure` opportunity (`src/farmbench/engine/profit-opportunities.ts:314-319`).
- **Sticky crop block (v1 F-05):** `standBlocksLandSale` narrows it and adds recovery affordances (`src/farmbench/tools/registry/leases.ts:82-87,383-410`).
- **No land-sale scenario (v1 F-09):** `structure_land_sale` mechanic scenario exists (`src/farmbench/runner/scripted.ts:1156-1176`) and is committed in `docs/reference/scripted-year-baseline.json`.

## Recommended fix order

1. **F-01, F-02** — exercise `sell_structure` in the runtime scenario and correct the opportunity's `enablingTool`; without these the primary action lacks proof and discovery.
2. **F-03, F-04** — advertise sale affordances/quotes in `get_structure_status` and the observation slice so all six structures are reachable from one read.
3. **F-05** — replace the static book quote with an auditable land-value band and publish a hold-vs-sell NAV counterfactual.
4. **F-06** — define structure/work-order policy on parcel sale and add invariant coverage.
5. **F-07, F-08** — close the non-schema transport-cost seam and reconcile baseline prose with the committed JSON.
6. **F-09, F-10** — preserve the verified mechanics as regression guards and re-run the fixed-seed probes when the mount permits.
