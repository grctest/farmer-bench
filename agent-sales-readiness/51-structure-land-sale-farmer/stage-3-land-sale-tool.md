# Stage 3 — Land sale tool

The second intended action is to call `sell_land` from `leases.ts` through the public dispatcher. **The tool is genuinely exposed and reachable** — it is entry `order: 29.2` in `leasesToolEntries` and that array is spread into the canonical registry. The practical blocker is that the tool only accepts owned parcels while the seed-1 starting farm holds one leased parcel, so an agent must first buy land; unlike `buy_land`, the sale quote is caller-supplied rather than engine-derived.

## What works

- `sell_land` is defined at `src/farmbench/tools/registry/leases.ts:297-419` with `name: 'sell_land'`, `domain: 'leases'`, `action: 'sell_land'`, `phase: 'M/A/E'` (`:300-303`). `leasesToolEntries` is imported and spread at `src/farmbench/tools/registry.ts:55,150`, so `listTools`/`toolsForPhase` will publish it; [[lat.md/tool-domains#Registry groups]], [[lat.md/tool-catalog#Money and risk]].
- It resolves the parcel from state, rejects unknown ids (`leases.ts:309-314`) and non-owned tenure (`:315-321`), and on success removes the parcel and its fields from state (`:401-407`) while recomputing `finance.cashCents` from the ledger (`:397-400`).
- The fallback schema publishes the real handler arguments — `tools.sell_land` in `src/farmbench/tools/input-schema-fallbacks.json` includes `parcelId`, `parcel_id`, `salePriceCents`, `sale_price_cents`, `costBasisCents`, `cost_basis_cents`, and `fallbackArgKeysFor` merges the common set (`src/farmbench/tools/input-schema-fallbacks.ts:389-395`). A native tool caller can actually send the arguments the handler reads. [[lat.md/tool-domains#Schema fallbacks]]
- `buy_land` (`leases.ts:178-296`) is the reachable acquisition path: it prices from the catalog, checks cash, posts a balanced ledger entry and adds an owned parcel with `marketValueCents: totalCents` (`:265`) plus a plantable field (`:269-282`).

## What is broken or missing for an AI agent

- **No owned parcel at start.** `buildStartingState` creates exactly one parcel with `tenure: 'leased'` (`scenario.ts:331-339`); the seed-1 probe confirms opening `land: 0`. `sell_land` therefore rejects every parcel until the agent spends cash on `buy_land`. The persona's "sell a parcel" action is not available on day 1.
- **F-04 — caller price, not an engine quote.** `salePriceCents` is taken from the caller when present and only falls back to `held.marketValueCents ?? 0` (`leases.ts:333-346`); cost basis is likewise caller-controlled (`:347-360`). `marketValueCents` is a static historical figure written at purchase (`:265`) or auction (`src/farmbench/tools/registry/land-auctions.ts:423`) and is never re-marked to a live market path. There is no rejection of an off-market price, so a caller can mint cash and NAV.
- **F-07 — no sale affordance in observation.** `profit-opportunities.ts` advertises `buy_land` (`bootstrap_land`, `:223-227`) but no `sell_land`, and `buildObservation` has no parcel view (`observe.ts`); the agent must infer the tool's existence from the tool list alone.
- **F-08 — no structure/parcel linkage on sale.** `sell_land` filters only `land.parcels` and `fields` (`leases.ts:401-407`); any `state.structures` on that parcel remain in NAV, so "selling the farm" realizes land but not structures.

## How to fix

- Keep the existing registration (it works), but add an engine-derived quote: look up the parcel's current market value from a catalog/land-value path (e.g. `STORY_COUNTY_LAND` bands in `calibrated-finance.ts`) or the recorded `marketValueCents`, and **ignore** any caller `salePriceCents`/`costBasisCents`; return the quote in `data` for observability.
- Publish a `sell_land` opportunity gated on `owned parcel && no cropStand`, and add a `get_land_status` read tool so the agent can see tenure, market value and basis before deciding.
- Decide and document whether structures tied to a sold parcel should be sold/reassigned; if so, route them through the new `sell_structure` tool in one atomic transaction.

## Evidence

Source-verified: `leases.ts:178-296,297-419` (definition, registration order, price handling, settlement), `registry.ts:55,150`, `input-schema-fallbacks.json` (`tools.sell_land`) and `input-schema-fallbacks.ts:389-395`, `scenario.ts:331-339`, `land-auctions.ts:423`, `profit-opportunities.ts:223-227`. Seed-1 probe succeeded and reported opening `land: 0`; no land sale appears in the reference year. [[lat.md/land-water#Parcels and ownership]]
