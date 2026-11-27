# Stage 3 — Land sale tool

`sell_land` is genuinely exposed and reachable through `leasesToolEntries`, and since v1 it has been hardened to use an engine quote and ignore caller price/basis. The reachability caveat is unchanged: the canonical opening has only a leased parcel, so the agent must first execute `buy_land`.

## What works

- `sell_land` is entry `order: 29.2`, phase `M/A/E` (`src/farmbench/tools/registry/leases.ts:335-340`) and `leasesToolEntries` is spread into the registry (`src/farmbench/tools/registry.ts:154`). [[lat.md/tool-catalog#Tool catalog#Money and risk]]
- Ownership is enforced: `held.tenure !== 'owned'` returns `VALIDATION_ERROR` (`leases.ts:367-373`), and a lien guard can return `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: 'release_lien'` (`:352-366`).
- The engine quote path (`parcelSaleQuoteCents`, `parcelCostBasisCents`) and caller-price rejection are at `leases.ts:374-382,424-453`; the committed `structure_land_sale` scenario proves the tool settles 4,900,000 cents of cash through the dispatcher (`src/farmbench/runner/scripted.ts:1156-1176`; baseline `targetValueFlowCents` 4,900,000).
- `buy_land` has no caller price — it uses catalog `purchase_price_cents_per_acre * acres` plus closing (`leases.ts:247-252`) — so a buy-then-sell loop cannot be minted through price overrides.

## What is broken or missing for an AI agent

- **F-05:** the quote is the recorded `marketValueCents` (purchase price + closing) set at buy time (`leases.ts:251-252,302`; `src/farmbench/engine/parcel-transfers.ts:80-89`), not a land market revaluation. The committed sale loses 100,000c NAV to the second 2% closing charge.
- **F-06:** a successful sale filters `land.parcels` and `fields` only (`leases.ts:500-505`); structures and work orders tied to the parcel are neither sold nor rebound.
- The tool is an immediate mutation, not a work order, so there is no `workOrderId`/queued state for an agent to schedule or cancel.
- `salePriceCents`/`costBasisCents` remain in the published schema (`src/farmbench/tools/input-schema-fallbacks.json`, `tools.sell_land`), which invites callers to pass them even though they are ignored (reported in `ignoredArgs`, `leases.ts:518-523`).

## How to fix

1. Replace the book quote with a documented land-value band/index and reconcile closing costs into NAV.
2. Decide and implement the structure/work-order policy on parcel sale, with invariant coverage.
3. Remove the ignored price keys from the generated schema or mark them deprecated in the tool description.

## Evidence

`src/farmbench/tools/registry/leases.ts:335-529`; `src/farmbench/tools/registry.ts:154`; `src/farmbench/engine/parcel-transfers.ts:55-96`; `src/farmbench/engine/scenario.ts:334-339`; `src/farmbench/runner/scripted.ts:1156-1176`; `docs/reference/scripted-year-baseline.json` (`structure_land_sale`). [[lat.md/land-water#Parcels and ownership]] Probe unavailable (EIO), see F-10.
