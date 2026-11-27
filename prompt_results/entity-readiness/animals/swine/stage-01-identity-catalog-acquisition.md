# Stage 1 — Identity, catalog and acquisition

**Stage verdict: Partially functional.** `swine` is a distinct, validated catalog animal at 30000¢/head and `buy_livestock` is a registered M/A/E tool that debits cash, writes a herd, posts a balanced ledger entry and starts feed/water reserves; the `swine_finish` alias resolves to the same species. But the 100-head ceiling is skipped whenever a housing is named, the advertised 8-sow ceiling has no implementation, the documented `ANIMAL_IDS` symbol does not exist, and the catalog `feed` list disagrees with the engine ration card. Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| `swine` catalog id, name "Swine", 30000¢/head, 8 L water, 1.5 kg manure, 2.5 kg feed | source-verified | `catalog/data/animals/animals.json:95-110` | pass |
| `parseAnimalCatalog` validates and rejects duplicate ids / unknown facility species | source-verified | `catalog/animals.ts:17-45` | pass |
| `AnimalCatalogSchema` closes the animal table; no `ANIMAL_IDS` symbol exists | source-verified | `catalog/schemas.ts:295-305`; grep over `src/` finds only `ANIMAL_IDS_PER_OP_CAP` | **fail (SW-12)** |
| `swine_finish` alias resolves to `swine` (no hidden nursery/sow species) | source-verified | `tools/livestock/registry-livestock-sales.ts#canonicalSpeciesId:1075-1111` (`:1080`), `engine/livestock-tick.ts:103` | pass |
| Three distinct, resolvable facility rows with own capacities/costs | source-verified | `animals.json:167-203` (`facility_swine_finisher_small` 1000, `_commercial` 2400, `_nursery_standard` 3500) | pass as data |
| Facility `design_head_capacity` is read by MMP only, not acquisition/tick | source-verified | `engine/manure-management.ts:315,322`; grep finds no other consumer | **fail (SW-01)** |
| `buy_livestock` schema admits head/species; `housingId` absent from provider schema | source-verified | `tools/input-schema-fallbacks.json` `buy_livestock` keys + `fallbackArgKeysFor` `COMMON_TOOL_ARG_KEYS` merge (`input-schema-fallbacks.ts:276-293`) | **fail (SW-06)** |
| 100-head cap enforced without a housing; skipped with one | source-verified | `registry-livestock-sales.ts:1156-1191` | **fail (SW-01)** |
| 8-sow cap enforced | source-verified | grep for `sows|sowCount|maxSows` over `src/` returns no implementation; `units` is catalog prose (`animals.json:97`) | **fail (SW-01)** |
| Herd status / guide publish gestation, ration, growth, forecast | source-verified | `observe-views.ts:1564-1733, 1942-1982`; `registry/foundation.ts` `get_herd_status` | pass |
| Ledger debit/credit balanced; cash recomputed from ledger | source-verified | `registry-livestock-sales.ts:1245-1253, 1388-1391`; `ledger.ts#postLedgerEntry:132` | pass |

## Public tool / action and exact schema

- `buy_livestock` (`tools/livestock/livestock.ts:24-34`): domain `livestock`, action `buy`, phase `M/A/E`, no `available` predicate, no hand-written `inputSchema`. Generated closed fallback schema (`registry.ts#fallbackInputSchema:243-256`) = `TOOL_ARG_KEYS_BY_NAME['buy_livestock'] ∪ COMMON_TOOL_ARG_KEYS` plus `dry_run`; it admits `species`, `speciesId`, `head`, `headCount`, `action`, `herd_id` but **not** `housingId` (`input-schema-fallbacks.ts:9125+`). Handler reads `speciesId|species`, `head|headCount`, `housing`, `housingId`, `daysBred` (`registry-livestock-sales.ts:1120-1161`).
- `manage_livestock` (`livestock.ts:8-22`): `available: state.livestock.length > 0`, domain `livestock`, M/A/E; actions `inspect`, `feed`, `water`, `collect`, `treat`, `sell`, `movement`, `report_disease`, `standstill_status`, `depopulate`, `minerals`, `colostrum`, `breed`, `reserves`, `growth_curve`, `shelter`, `microclimate`, `parturition`.
- Dispatch validation uses the broad open `validationInputSchema` (`registry.ts:411, 418-427`; `runner/tool-validation.ts:54`), so `housingId` validates at dispatch but is not provider-advertised. Aliases normalized at `registry-types.ts#normalizeToolArgKeys:276`.

## Registration / availability predicate

`TOOL_REGISTRY` assembled once, duplicate names rejected at construction (`registry.ts:380-441`); `providerVisibleTools` excludes placeholders (`:520-522`); `exportToolSchemas` projects provider view (`:586-598`); `availableToolsForState` filters phase + `available` + `prerequisite` + `LIVESTOCK_ONLY_TOOLS` (`:498-517`). `buy_livestock` has no state predicate so it is always callable; `manage_livestock` appears only after `state.livestock.length > 0`.

## Handler

`buyLivestock` (`registry-livestock-sales.ts:1114-1416`): canonicalizes species, rejects unknown species/bees/non-integer head, resolves housing struct, checks capacity, derives age only from catalog (`purchase_age_days`/`adult`, caller age args ignored at `:1199-1205`), computes `pricePerHead * head` from catalog, checks cash, posts ledger, appends purchase movement + genetics records, optionally schedules a parturition item, recomputes cash.

## Engine mutation

New/updated `HerdState` with `head`, `valueCents`, 3-day starter feed/water reserves (`PURCHASE_STARTER_RESERVE_DAYS = 3`, `:1054`), `housing`, optional `housingId`, `daysSinceBirth`, `premisesId`; `state.ledger`, `state.genetics`, `state.scheduled`, `finance.cashCents`.

## Scheduler / Night caller

Tick order `tick.ts#runTick:80` → `createLivestockSystem` (`livestock.ts:332`) every phase; `advanceHerdForTick` (`livestock-tick.ts:536`) consults `HERD_HOUSING_CAPS.swine = 100` only for a density penalty (`:747-750`), never for an acquisition-cap recheck.

## Persisted state + invariants

`assertStateInvariants:89` → `assertLivestock` (`invariants-livestock.ts:262-279`) checks non-negative head/value/reserves; `:807-812` asserts unique inventory/herd ids; `assertNonNegative:854` sweeps herd head/value/reserves (`:910-915`). No invariant asserts the 8-sow or (with housing) 100-head cap.

## Observation / alert

`get_herd_status` / `observe-views.ts` publish per-herd head, value, health, ration cover days and cull candidacy (`:576-590, 1564-1733`); `buildObservation` (`observe.ts:1669`) projects the herd blocks.

## Ledger / NAV settlement

Purchase posts `livestock` debit / `cash` credit (`registry-livestock-sales.ts:1245-1253`); NAV counts `herd.valueCents` and feed reserve value (`scoring.ts:458, 470, 635`), with `livestockNavValueCents` delta (`scoring.ts:387-394`).

## Exact source symbols

`catalog/animals.ts#parseAnimalCatalog:17`; `catalog/schemas.ts#AnimalCatalogSchema:295`; `tools/livestock/registry-livestock-sales.ts#speciesForLivestockProduct:84`, `#HERD_CAPACITY_CAPS:1044`, `#canonicalSpeciesId:1075`, `#buyLivestock:1114`; `tools/livestock/livestock.ts#livestockToolEntries:8`; `tools/registry.ts#TOOL_REGISTRY:380`, `#availableToolsForState:498`, `#providerVisibleTools:520`; `tools/input-schema-fallbacks.ts#fallbackArgKeysFor`; `engine/livestock-constants.ts#HERD_HOUSING_CAPS:7`; `engine/livestock-tick.ts#advanceHerdForTick:536`; `engine/state/invariants.ts#assertStateInvariants:89`.

## Gaps

- **SW-01 (High)** — 100-head cap conditional on no housing; 8-sow cap unimplemented; facility capacity column only feeds MMP.
- **SW-06 (Medium)** — `housingId` missing from provider schema.
- **SW-12 (Medium)** — `ANIMAL_IDS` anchor absent; catalog `feed` lists `layer-ration` where `SPECIES_RATIONS.swine.required` requires `fodder-roots`.
- **SW-09 (Medium)** — bought swine get no `daysSinceBirth` (no catalog `purchase_age_days`), so age-based gates assume maturity.
