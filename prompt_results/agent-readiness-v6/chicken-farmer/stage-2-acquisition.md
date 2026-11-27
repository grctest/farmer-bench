# Stage 2 — Acquisition

**Question:** Does `buy_livestock` for canonical `layer`/`broiler` (and aliases) acquire birds with correct housing caps, returned herd id, starter reserves and cash charge?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| `buy_livestock` is registered once with sales handler | `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` line 1403; registration in `src/farmbench/tools/registry/livestock.ts` | source-verified | Pass |
| Aliases `layer`/`layers`, `broiler`/`meat_chicken` canonicalize | `registry-livestock-sales.ts#canonicalSpeciesId` lines 1343–1388 | source-verified | Pass |
| Per-species caps are enforced (layer 1500, broiler 2500) and minimum flock size (broiler 300) | `HERD_CAPACITY_CAPS` lines 1316–1317, `HERD_MIN_CAPACITY_CAPS` line 1334; gate at lines 1429–1483 | source-verified | Pass |
| New herds receive starter feed/water reserves | `PURCHASE_STARTER_RESERVE_DAYS` (3) applied in `buyLivestock` (per `lat.md/tool-plumbing.md`) | source-verified | Pass |
| Purchased bird age defaults exist for poultry | `SPECIES_GROWTH_CURVES[speciesId]?.daysToMarket` used for layer/broiler at lines 1534–1537 | source-verified | Pass |
| Housing capacity is checked at placement/build | `src/farmbench/engine/housing.ts#checkHousingCapacity` line 500; structure headroom layered at `buyLivestock` lines 1464–1483 | source-verified | Pass |
| `order_input` buys feed/bedding with delivery lead time | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` | source-verified | Pass |

## Trace

- **Public tools/actions:** `buy_livestock` (`species`, `head`, optional `housingId`), `order_input` (feed/bedding), `manage_housing`.
- **Availability:** mutation tools are hidden until `hasDomain(state, 'livestock')` (`src/farmbench/tools/registry.ts#availableToolsForState`); acquisition is the enabling step.
- **Handler:** `buyLivestock` canonicalizes species, rejects `bees`, enforces min/cap, charges cash, creates a herd with a deterministic id and starter reserves.
- **Engine mutation:** `state.livestock` append; ledger cash debit; inventory reserve write.
- **Observation:** returned `herdId` plus `get_herd_status` / `buildObservation` herd rows.
- **Settlement:** cash at purchase; inventory feed/water drawn down daily at Night.

## What works

The canonical layer/broiler ids and common aliases are accepted; caps are state-derived and include structure headroom, so a purchase cannot silently overstock housing. The returned herd id and starter reserves make the next care actions reachable. Feed/bedding can be ordered with a delivery date, so an agent can plan the bunk before birds arrive.

## What is broken or missing

A 2,500-head broiler purchase is legal at the cap but cannot be housed by default structures without an explicit `build_structure`/housing setup; the gate is permissive until a housingId is named. The prompt's "verify returned herd id rather than assuming unlimited housing" is therefore a real agent obligation, not a guarantee. Minimum broiler flock 300 also raises the entry cash floor; no persona-specific acquisition budget is published.

## Fix

Return `housingHeadroom` and `requiresHousing: true` in the `buy_livestock` success payload when the requested head exceeds current structure capacity, with `enablingTool: 'build_structure'`. Publish a layer/broiler starter-cost band in `get_profit_levers` as a catalog estimate.

## Regression scenarios

- **Positive:** `buy_livestock species:layer head:200` returns a new `herdId`, 3 days of feed/water, and a single cash debit.
- **Negative:** `species:broiler head:100` is rejected below the 300-head minimum; `head:3000` is rejected above the 2500 cap; neither mutates cash or herds.
