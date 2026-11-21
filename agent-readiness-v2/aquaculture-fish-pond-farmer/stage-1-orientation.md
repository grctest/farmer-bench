# Stage 1 — Orientation

**Question:** Can an agent playing a pond-only season discover that fish ponds exist, learn the required tool names, and find the published economics before acting?

**Answer (v2):** No. The four pond tools are registered and visible on day 1 with correct schemas, but every *discovery* surface the design docs point to still omits aquaculture, and the build result still does not return the `pondId` required by the next steps. Since v1, none of the seven remediation passes changed any of this.

## Intended behavior (cite lat.md)

The docs frame aquaculture as a bounded, this-year enterprise documented alongside shearing under routine procedures: `lat.md/livestock-systems.md#Routine procedures` links `[[src/farmbench/engine/animal-enterprises.ts#buildFishPond]]` and its stock/harvest/sell siblings as a "bounded this-year aquaculture cycle with published provisional prices." `lat.md/tool-catalog.md#Tool catalog#Crop and animal expansion` says `[[src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries]]` registers "pond, harvest and sale tools."

Discovery is supposed to come from three places:

- `get_enterprise_status` — the diversified-enterprise read described in `lat.md/enterprise-economics.md#Enterprise economics#Diversified enterprises`.
- `get_profit_levers` — `lat.md/tool-catalog.md#Info, compliance, and systems` calls it "a read-only list of revenue and cost-saving levers with prerequisite tools."
- Observation `opportunities` — `lat.md/tools.md#Observations` says the bounded opportunity list comes from `[[src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities]]`, the same catalog the `get_profit_levers` tool publishes.

Tool visibility is governed by `[[src/farmbench/tools/registry.ts#providerVisibleTools]]` and `[[src/farmbench/tools/registry.ts#availableToolsForState]]` (`lat.md/tools.md#Tool registry`), with generated schemas from `[[src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor]]` (`lat.md/tool-domains.md#Schema fallbacks`).

## What works now (current source)

- `build_fish_pond`, `stock_fish_pond`, `harvest_fish_pond`, and `sell_fish` are all present in `TOOL_REGISTRY`, registered at orders 149–152 in `src/farmbench/tools/registry/crop-animal-expansion.ts:331-428`. They are **not placeholders**: `[[src/farmbench/tools/registry.ts#providerVisibleTools]]` (`src/farmbench/tools/registry.ts:441-443`) hides only entries with `placeholder === true`, and `[[src/farmbench/tools/registry.ts#PLACEHOLDER_TOOL_NAMES]]` (`:486-490`) excludes none of them.
- They have **no `available` predicate**, so `[[src/farmbench/tools/registry.ts#availableToolsForState]]` (`src/farmbench/tools/registry.ts:431-438`) returns them from the first morning. A herd is **not** required, despite three of them declaring `domain: 'livestock'`.
- Their fallback schemas carry the real arguments: verified in `src/farmbench/tools/input-schema-fallbacks.json` → `tools` map: `build_fish_pond → ['action','acres']`, `stock_fish_pond → ['action','fingerlings','pondId']`, `harvest_fish_pond → ['action','pondId']`, `sell_fish → ['action','quantityLb']`. `[[src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema]]` (`:157-169`) types `acres` and `quantityLb` as numbers (`lb`/`acres` numeric suffixes) and `pondId` as a string (`Id` suffix). Wave A's `COMMON_TOOL_ARG_KEYS` merge (`fallbackArgKeysFor`, `:144-152`) does not remove these.

## What is broken or missing now (current source)

1. **`get_enterprise_status` never mentions aquaculture.** `[[src/farmbench/tools/registry/diversification.ts#diversificationToolEntries]]` builds the result at `src/farmbench/tools/registry/diversification.ts:171-182` from `state.extendedSystems?.diversified` plus `AGRITOURISM_OFFERINGS` only. Probe `dataKeys = ['diversified','offerings']`, no pond data. An agent asking "what enterprises can I run?" is told about agritourism, energy, and digesters — never fish.

2. **`get_profit_levers` has no fish lever.** `[[src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES]]` (`src/farmbench/engine/profit-opportunities.ts:15-142`) lists 21 levers — crop, value-added, direct/specialty sale, forage, perennial, storage, precision, beneficials, programs, plan, herd, bees, health, processing, agritourism, energy, digester, land_enterprise, automation — but **no pond entry**. `opportunityAvailable` (`:144-185`) has no `case 'pond'`. `[[src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries]]` projects this catalog, so `get_profit_levers` and observation `opportunities` can never name `build_fish_pond`. Probe: the 17 visible levers and the 4 observation opportunities contained no pond entry.

3. **Observation has no aquaculture view.** `[[src/farmbench/engine/observe.ts#buildObservation]]` projects fields, herds, work orders, alerts, notices, cash flow, and opportunities (up to four, per `lat.md/tools.md#Observations`), but has no `ponds` field, no pond id, and no stock-ready/harvest-ready alert. A source-wide search confirms `observe.ts` contains no fish/pond reference. Probe: `get_observation` on day 1 returned `notices: []`; on day 125 every skipped day was a `quiet_day_hint` with no pond alert — the pond is invisible to the agent's world model.

4. **The build result does not return the pond id.** `[[src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries]]` returns only `{ acres: result.quantity }` for `build_fish_pond` (`src/farmbench/tools/registry/crop-animal-expansion.ts:349`). Probe: `data = {"acres":1}`. The only stocking/harvesting handle is `pondId`, so the agent must guess the private format `POND-${yearIndex}-${n}` from `[[src/farmbench/engine/animal-enterprises.ts#buildFishPond]]` (`src/farmbench/engine/animal-enterprises.ts:166`) or read raw state. `get_inventory` and `get_nav_breakdown` also expose no pond id. There is no `get_fish_pond_status` read tool.

5. **No published price/economics catalog.** The docs call the prices "provisional" and "published" (`lat.md/catalog-domains.md#Registers and realism data`, `lat.md/catalog.md#Catalog bundle`), but the numbers are module constants in `src/farmbench/engine/animal-enterprises.ts:18-23`. A source-wide search of `src/farmbench/catalog/**` (both `.ts` and `catalog/data/*.json`) finds **no** fish row in `PROVISIONAL_REGISTER`, `SOURCE_REGISTER`, or any catalog JSON. The agent cannot query a price; the only way to learn the economics is to read source.

6. **No `aquaculture` active domain.** `[[src/farmbench/engine/active-domains.ts#activeDomains]]` and `[[src/farmbench/engine/active-domains.ts#domainCapabilityMap]]` (`src/farmbench/engine/active-domains.ts:11-32,46-94`) cover livestock, apiary, machinery, storage, manure, and extendedSystems but not aquaculture — so even state-presence activation (prompt §4) is unwired. See finding N2.

## Exact fixes

1. Add an `aquaculture` block to `get_enterprise_status` data in `src/farmbench/tools/registry/diversification.ts:171-182`: `{ ponds: state.extendedSystems?.aquaculture?.ponds.map(p => ({ id, acres, fingerlings, daysGrowing, harvestReady })) ?? [], economics: <published table> }`.
2. Add a `pond` lever to `PROFIT_OPPORTUNITIES` in `src/farmbench/engine/profit-opportunities.ts:15-142`: `{ id: 'pond', label: 'Build and harvest a fish pond', tool: 'build_fish_pond', requires: 'cash for pond capital' }`, plus `case 'pond': return state.finance.cashCents > 0;` in `opportunityAvailable` (`:144-185`). It then flows to both `get_profit_levers` and observation `opportunities`.
3. Change the `build_fish_pond` result data at `src/farmbench/tools/registry/crop-animal-expansion.ts:349` to `{ acres: result.quantity, pondId: result.state.extendedSystems?.aquaculture?.ponds.at(-1)?.id }`.
4. Add a `get_fish_pond_status` tool entry in `src/farmbench/tools/registry/crop-animal-expansion.ts` returning pond id, acres, fingerlings, `daysGrowing`, `daysRemaining`, and `harvestReady`.
5. Add a `ponds` view and pond alerts (stock-ready, harvest-ready, cash-needed) to `[[src/farmbench/engine/observe.ts#buildObservation]]`, mirroring the `readiness`/`herdCare` pattern in `lat.md/tools.md#Observations`.
6. Add `'aquaculture'` to `activeDomains` and `domainCapabilityMap` in `src/farmbench/engine/active-domains.ts` keyed on `extendedSystems?.aquaculture?.ponds?.length > 0`.
7. Move the economics into a catalog JSON domain plus `PROVISIONAL_REGISTER`/`SOURCE_REGISTER` rows (see F7) and surface them through a read tool.

**Severity:** Critical — without discovery and the pond id, a provider-driven agent cannot enter the loop through the advertised surfaces. See [findings-and-fixes.md](findings-and-fixes.md) F2, F7, N2.
