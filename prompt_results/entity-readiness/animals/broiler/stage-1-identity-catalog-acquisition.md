# Stage 1 — Identity, catalog and acquisition

**Stage verdict:** Partially functional. Exposed/reachable/executed/effective/settled pass; a published batch-size contract is not enforced, so "Reachable → Effective" is only partial.

## What the stage must do

The catalog ID `broiler` with display name `Broiler` must load; a 300–2,500-head batch must be placeable; the bird must be distinct from `layer` and not merely a generic `chicken` alias; `createLivestockSystem` must instantiate a real stable-ID herd; acquisition must debit cash at the published 400¢/head; the tool must be provider-visible in the livestock domain; sub-300 and >2,500 orders must be rejected with specific codes; cash must not mint birds.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `broiler` loads via `parseAnimalCatalog`, name `Broiler`, 400¢/head, 0.11 kg feed, 0.22 L water, 0.03 kg manure | `src/farmbench/catalog/animals.ts:9-45` `parseAnimalCatalog`; `src/farmbench/catalog/data/animals/animals.json:22-39` | source-verified, committed-artifact |
| Distinct from `layer`; `chicken`/`meat_chicken` are aliases resolving to `broiler` | `animals.json:5-21` vs `:22-39`; `registry-livestock-sales.ts:1075-1111` `canonicalSpeciesId` | source-verified |
| Batch caps 2,500 (buy) / 2,500 (housing) | `registry-livestock-sales.ts:1043-1052` `HERD_CAPACITY_CAPS`; `livestock-constants.ts:7-15` `HERD_HOUSING_CAPS` | source-verified |
| No 300-head minimum; housing struct path bypasses cap | `registry-livestock-sales.ts:1137-1141`, `:1156-1191` | source-verified |
| `createLivestockSystem` builds herd system | `livestock.ts:332-350`; called by `tick.ts:26-43` canonical order | source-verified |
| Runtime confirmation of a visible buyer tool / successful purchase | none — no authorized dispatcher probe | not re-probed |

## Full trace

**Public tool / action + schema.** `buy_livestock` (`src/farmbench/tools/livestock/livestock.ts:24-33`), domain `livestock`, action `buy`, phase `M/A/E`, no hand-written `inputSchema` → generated from fallbacks (`tools/registry.ts:392-427`). Exported schema admits `species`/`speciesId`, `head`/`headCount`, `housing`, `housingId`, `action` (`input-schema-fallbacks.ts:482-496, 574-589`). `market-recalculate` note: `head` is aliased to `headCount` by `normalizeToolArgKeys` (`registry-types.ts:238`) but `buyLivestock` reads both forms (`registry-livestock-sales.ts:1120-1123`), so the alias is harmless.

**Registration / availability predicate.** `TOOL_REGISTRY` assembled at `tools/registry.ts:380-429`; duplicate names throw at `:432-441`. `buy_livestock` has no `available` and no `prerequisite`, so it is visible in every state (needed to create the first herd). `providerVisibleTools` hides only placeholders (`registry.ts:519-522`); `exportToolSchemas` projects the same set (`:586-599`). Exactly one registration exists (grep of all `name:` entries).

**Handler.** `buyLivestock` at `registry-livestock-sales.ts:1114-1416`. It canonicalizes species (`:1120-1122`), resolves the animal from catalog (`:1124-1129`), rejects non-positive/non-integer `head` (`:1137-1139`), computes cap from `HERD_CAPACITY_CAPS` (`:1156`), and checks housing (`:1160-1191`).

**Engine mutation.** Fresh herd created with `createId('herd', nextSequenceNumber(...))` (`:1284`), `valueCents = pricePerHead * head` (`:1228-1231`), 3-day starter feed/water reserves from catalog rates (`:1285-1298`), `premisesId`, and a purchase movement record (`:1329-1341`). Genetics rows are appended `head` times (`:1342-1357`) but `appendGeneticsRecord` self-bounds at 400 (`livestock-cohorts.ts:864-882`), so no invariant crash at 2,500 head.

**Scheduler / Night caller.** None for acquisition (synchronous tool mutation). `createLivestockSystem` (`livestock.ts:332`) consumes the persisted herd on every phase tick via `advanceHerdForTick` (`livestock.ts:510`, wired at `tick.ts:32,80-106`).

**Persisted state + invariants.** Herd fields (`head`, `valueCents`, `feedReserveKg`, `waterReserveL`, `premisesId`, `movements`) validated by `assertLivestock` (`state/invariants-livestock.ts:262-279`) and `assertStateInvariants` (`state/invariants.ts:89,116`). Ledger balanced by `assertLedgerBalanced` (`invariants.ts:698`). All pass source review.

**Observation / alert.** `get_herd_status`/`herdStatus` (`tools/registry/foundation.ts:188-260`) and `herdDecisionProjection` (`observe-alerts.ts:1419-1482`) publish head, reserves, welfare, standstill. Housing capacity is visible via housing read tools (`tools/registry/housing.ts`).

**Ledger / NAV settlement.** Acquisition posts `{livestock debit, cash credit}` at cost (`:1245-1253`) and recomputes `finance.cashCents` from the ledger (`:1388-1391`). NAV carries `herd.valueCents` via `livestockNavValueCents` (`zone-observability.ts:304-345`). No cash mint: price is catalog-derived (`:1228-1231`) and cash sufficiency is checked (`:1235-1241`).

**Exact source symbols.** `parseAnimalCatalog` `catalog/animals.ts:17`; `buyLivestock` `tools/livestock/registry-livestock-sales.ts:1114`; `HERD_CAPACITY_CAPS` `:1044`; `canonicalSpeciesId` `:1075`; `HERD_HOUSING_CAPS` `engine/livestock-constants.ts:7`; `createLivestockSystem` `engine/livestock.ts:332`; `TOOL_REGISTRY` `tools/registry.ts:380`; `normalizeToolArgKeys` `tools/registry-types.ts:276`. All `source-verified`.

## Gate detail

- **Exposed:** pass — one registry entry, correct domain, provider-visible, generated schema covers `species/head/housing`.
- **Reachable:** partial — tool always visible; a 300–2,500 order is *not* gated at 300 (BR-01).
- **Executed:** pass — validation at `dispatcher.ts:1154-1179`, normalization at `:1385-1389`, real handler mutation.
- **Effective:** pass — stable-ID herd, cash debited at 400¢/head.
- **Observable/recoverable:** pass — status tools expose head/reserves; specific `UNKNOWN_SPECIES`, `INSUFFICIENT_FUNDS`, `HOUSING_CAP_EXCEEDED`.
- **Settled/durable:** pass — postings balanced; state survives `runTick` invariants.
- **Repeatable/economical:** pass (source) — repeated buys add head to the existing herd (`:1257-1282`); no runtime proof.

## Findings touching this stage

BR-01 (High), BR-13 (Low). See `findings-and-fixes.md`.
