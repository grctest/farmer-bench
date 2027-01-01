# 07 — Profit allocation

## Scope

Reconcile seed, shared labour, grading/cooling, rotation effects, bunch revenue, and oilseed/lb revenue into cash, receivables, inventory, and NAV; verify each enterprise's contribution separately.

## Context

Seed `--seed 1` (not run); ruleset `standard`; opening `F-001` zones; horizon 365 days. Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Check | Tool / action & schema | Registration & availability | Handler | Engine mutation | Scheduler / Night | Persisted state & invariants | Observation / alerts | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Flower enterprise budget | `get_observation` / `get_enterprise_status` | observed via `flowerEnterpriseObservation` | `flowerEnterpriseBudget` | read-only | reads ledger + lots + postings | `revenueCents`, `labourCents`, `coolerCents`, `packingCents`, `cullLossCents`, `marginCents` per crop, with posting ids | `flowerEnterpriseView` in observation | not a ledger entry; reads ledger | `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget`, `#flowerEnterpriseObservation` | source-verified |
| Seed and input costs | `buy_inputs` / `plant_field` | inputs registry | `buy_inputs` / planting settlement | inventory + cash | n/a | `inventory` seed lots | `get_input_market` | cash debit | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`; `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` | source-verified |
| Shared labour cost | flower cut completion | `postFlowerCutLabour` | wage posting + hours | `ledger` labor debit, `workers` / `flowerCutLabour` seam | completion tick | posting keyed `crop:year:cut:scope` | observation readiness/hours | labor / cash or wages payable | `src/farmbench/engine/labor.ts#postFlowerCutLabour`; `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified |
| Cooler capital and operation | `build_structure` (`structureKind: flower_cooler`) | `structures` registry, order 30.x | `buildFlowerCoolerStructure` | posts 400,000c capital, creates `flower_cooler` structure, 24 owner hours | Night cooler energy/handling | structure `bunchCapacity: 2400`, setpoints; cooler allocations in budget | `get_structure_status`; cooler alerts | cash debit; structure NAV | `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `#buildFlowerCoolerStructure`; `src/farmbench/tools/registry/structures.ts` | source-verified |
| Grading / cull loss | `sell_direct` (`flower_cull` / `florist_direct`) | `marketChannelsToolEntries` | channel grade gate + `settledLotPriceCents` | `GRADE_DISCOUNTS` applied (`florist_a 0`, `b 0.08`, `c 0.22`, `cull 0.65`) | n/a | flower quality snapshot persisted on lot | `UNACCEPTED_GRADE`, cull disposal cost 25c/bunch | ledger on sale; disposal cost | `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`; `src/farmbench/engine/flower-enterprise.ts#disposeFlowerLot` | source-verified |
| Rotation effect | `plant_field` | `plantingRotationQuality` | `seedQuality` multiplier | none extra | n/a | stand initial quality | `get_field_status` | none until harvest | `src/farmbench/engine/field-history.ts#plantingRotationQuality` | source-verified |
| Inventory / NAV | `get_nav_breakdown` / `get_nav_detail` | observability | `computeNav` / `computeDetailedNav` | read-only | night rollover | `inventory` bucket holds bunch + lb lots; `lotLines` per lot with `productId`; no flower-only NAV bucket | `get_nav_breakdown` | inventory NAV at basis; forced liquidation haircut | `src/farmbench/engine/scoring.ts#computeNav`, `#computeDetailedNav`; `src/farmbench/engine/state/nav.ts#detailedNavSync` | source-verified — **MXF-01** and **MXF-07** |
| Receivables | `sell_spot`/`sell_direct` settlement account | n/a | `sellSpotLot` supports `receivables` | posts receivable; `deferredSaleClawbackCents` discounts | Night | `receivables` NAV bucket | `get_balance_sheet` | ledger | `src/farmbench/engine/scoring.ts#computeNav`; `src/farmbench/engine/markets.ts#sellSpotLot` | source-verified |
| Oilseed revenue | `sell_spot` / `sell_direct (oil_crush)` / `settle_specialty_contract` | as stage 06 | engine price per lb/bu | `sellSpotLot` ledger | Evening close | lot consumed; `marketSalePaths` counters | `get_market_offers` | cash + receivables | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | source-verified |

## Findings

- **MXF-01 (Medium, MX-07 confirmed open):** no separate flower NAV line; flower bunch lots are part of the generic `inventory` bucket (`computeNav`) and per-lot `lotLines` (`computeDetailedNav`), but there is no flower-enterprise asset/liability summary to reconcile with `flowerEnterpriseObservation`.
- **MXF-07 (Low):** `detailedNavSync` has no production caller.
- Each enterprise's revenue/cost is separately observable through `flowerEnterpriseBudget` (bunch side) and the generic crop/lot ledger filters (oilseed side); shared labor and cooler are allocated in `flowerEnterpriseBudget` using ledger and posting provenance.

## Status

- **Partially functional**: the cash/inventory/ledger reconciliation works for both enterprises, but the separate flower NAV line (MX-07) is still absent.
- Evidence class: `source-verified` only. Runtime probe: not performed.
- **Remediation (2026-12-31):** implemented and verified — the flower NAV bucket exists in `computeNav`, and `get_nav_breakdown` calls `detailedNavSync`. The pre-remediation findings above are retained as audit evidence. See `findings-and-fixes.md` Implementation status.

