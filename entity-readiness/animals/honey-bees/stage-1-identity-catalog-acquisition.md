# Stage 1 — Identity, catalog and acquisition (`bees`)

Verdict: **Partially functional** (Exposed ✓, Reachable ✓, Executed ✓, Effective ✓ with asset-basis caveat HB-11, Observable ✓, Settled ✓, Repeatable ✓ for the buy-side rejection). Relevant findings: HB-03 (ID generator split), HB-10 (stale symbol paths), HB-11 (catalog fee/asset drift).

## Public tool/action and exact schema

| Tool / action | Registration shape | Schema source |
|---|---|---|
| `buy_livestock` (`species: 'bees'`, `head`) | `livestockToolEntries` `order 81.1`, domain `livestock`, action `buy`, phase `M/A/E` — `tools/livestock/livestock.ts:23-34` | Generated closed fallback: `registry.ts:392-402` → `fallbackArgKeysFor('buy_livestock')` (`input-schema-fallbacks.ts:574-590`) + `COMMON_TOOL_ARG_KEYS:422-571` (`species`, `speciesId`, `head`, `headCount`, `housing`, `housingId`); dispatcher validation uses the broad domain schema at `registry.ts:411` |
| `manage_bees` `action=establish` | `apiaryToolEntries` `order 82`, domain `apiary`, action `manage`, phase `M/A/E` — `tools/livestock/apiary.ts:41-53` | Generated closed fallback (`action`, `site`, `colonyId`, `quantityKg`, `inventoryLotId`, …) from `input-schema-fallbacks.json` merged with `COMMON_TOOL_ARG_KEYS`; `exportToolSchemas` at `registry.ts:586-644` adds `dry_run` because `apiary` is in `DRY_RUN_DOMAINS:198-209` |

No hand-written `inputSchema` is supplied by either entry, so both are generated tools; `validateToolArgs` (`runner/tool-validation.ts:39-71`) uses the permissive `validationInputSchema` while the provider sees the closed `inputSchema`.

## Registration and availability predicate

- Single immutable `TOOL_REGISTRY` assembled at `tools/registry.ts:113-193` (`livestockToolEntries` at `:179`, `apiaryToolEntries` at `:183`); duplicate names throw at `:432-441`; `providerVisibleTools():520-522` hides only `placeholder` tools, of which these are not; `availableToolsForState():498-517` applies `available`/`prerequisite`. Neither `buy_livestock` nor `manage_bees` declares `available` or `prerequisite`, so both are reachable from a fresh opening farm (necessary for `establish`).
- Domain activation is state-derived: `activeDomains()` adds `apiary` and `bees` only when `state.apiary.length > 0` (`engine/active-domains.ts:16-18`); that does not gate `manage_bees`, so establishment is possible from an empty apiary.

## Handler

- `buyLivestock` (`tools/livestock/registry-livestock-sales.ts:1114-1136`) canonicalises `bee`/`bees` → `bees` via `canonicalSpeciesId:1074-1111`, finds the catalog animal, then returns `{ state (unchanged), code: 'VALIDATION_ERROR', data: { reason: 'use manage_bees establish for colonies' } }`. No ledger, inventory or apiary mutation occurs — specific and non-destructive. `HERD_CAPACITY_CAPS:1043-1052` deliberately omits bees.
- `manageBees` (`tools/livestock/registry-livestock-bees.ts:53-195`) handles `action === 'establish'` at `:116-194`: requires `context.catalog.apiary.colony`, rejects `state.apiary.length >= rules.max_colonies` with `CAPACITY_EXCEEDED`, rejects `finance.cashCents < rules.hive_value_cents` with `INSUFFICIENT_FUNDS`, then creates a colony with the catalog starting values and posts a balanced `apiary` debit / `cash` credit.

## Engine mutation

- Catalog identity: `catalog/data/animals/animals.json` row `id: bees`, `name: Bees`, `units: "<=30 colonies"`, `housing: apiary`, `feed: ["sugar-syrup"]`, `cycle: seasonal`, `products: ["honey_extracted","pollination"]`, `purchase_price_cents_per_head: 25000`; `catalog/data/apiary/apiary.json` `max_colonies: 30`, `hive_value_cents: 25000`, `starting_population: 20000`, `starting_health_pct: 80`, `starting_mite_level: 0.1`.
- `parseAnimalCatalog` (`catalog/animals.ts:17-45`) validates via `AnimalCatalogSchema` and rejects duplicate IDs; there is no closed `ANIMAL_IDS` union — `schemas.ts:295-305` declares `animals` as `Type.Array(AnimalDefinitionSchema)` with `id: Type.String`. The `bees` ID is established by catalog data, not by a closed schema set (HB-10).
- Establish writes `apiary[]` with `queenStatus:'queenright'`, `placement:'yard'`, `placementFactor:1`, `valueCents = round(25000 × 80/100) = 20000` (`registry-livestock-bees.ts:143-160`) and increments `extendedSystems.apiaryColonyHighWater` via `nextColonyId:35-49`.

## Scheduler / Night caller

`createApiarySystem` (`engine/bees.ts:728-1522`) is assembled only when the apiary catalog option is present (`engine/systems.ts:145,187-189`), and the dispatcher always supplies it (`runner/dispatcher.ts:390`); canonical tick slot `apiary` is third after agronomy (`engine/tick.ts:26-43,80-105`). No Night-only path is required for establishment.

## Persisted state and invariants

Colony records live in `FarmState.apiary` (`engine/state/types.ts:369`), persisted in hashed snapshots through `persistence/snapshot-storage.ts#writeSnapshotImpl` and revalidated on read (`persistence-formats.md`). `assertStateInvariants` (`engine/state/invariants.ts:89-119`) calls `assertApiaryContracts` and enforces unique apiary colony IDs at `:815`; `assertApiary` bounds health 0–100, population ≥ 0, mite 0–1, syrup stores, placement enum, queen status/recovering coupling and withdrawal ticks (`engine/state/invariants-livestock.ts:280-339`).

## Observation / alert

`buildObservation` publishes an `apiary` slice only when colonies exist (`engine/observe.ts:1359-1360,1684,1787`); `activeDomains` exposes `bees`/`apiary`; `visibleProfitOpportunities` offers `manage_bees` with `requires: 'an apiary'` (`engine/profit-opportunities.ts:142-145`); `get_apiary_quality` is a registered read tool (`tools/registry/foundation.ts:123-129`).

## Ledger / NAV settlement

Establishment debits `apiary` and credits `cash` 25,000¢ (`registry-livestock-bees.ts:161-177`) and refreshes `finance.cashCents` from `accountBalanceCents`. NAV sums the `apiary` bucket (`engine/scoring.ts:552`, `FORCED_LIQUIDATION_HAIRCUTS.apiary = 0.85` at `:662`). The residual asset is recorded at 20,000¢ at open, not 25,000¢ — see HB-11.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Pass | One `manage_bees` + one `buy_livestock` entry; no duplicate-name throw; closed generated schemas | source-verified |
| Reachable | Pass | No `available` predicate on either tool; `establish` works from empty state | source-verified |
| Executed | Pass | `buyLivestock` rejection at `:1130-1136`; establish ledger + state at `:128-194` | source-verified |
| Effective | Pass (partial) | 25,000¢ debited, 30 enforced, colony record persisted; asset basis 20,000¢ (HB-11) | source-verified |
| Observable + recoverable | Pass | Specific rejection reason names enabling tool; `activeDomains`, observation slice, opportunity | source-verified |
| Settled + durable | Pass | Balanced posting, cash refresh, invariant ID uniqueness | source-verified |
| Repeatable + economical | Partial | Repeat establishment works until cap; split/establish ID collision arises later (HB-03) | source-verified |

## Findings

HB-03 (split IDs), HB-10 (stale `ANIMAL_IDS`/`registry-livestock-buy.ts` references), HB-11 (catalog fee unused, asset booked at 80%). See `findings-and-fixes.md`.
