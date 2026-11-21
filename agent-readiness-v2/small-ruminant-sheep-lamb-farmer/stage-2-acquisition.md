# Stage 2 — Acquisition: buying sheep, feed, minerals and grazing

## Intended behavior (design docs)

The agent buys a foundation flock with `buy_livestock`, orders feed/minerals with
`order_input`, leases pasture with `lease_pasture` and assigns grazing with
`manage_pasture`, bounded by housing capacity
(`lat.md/livestock.md#Herds`, `lat.md/community-welfare.md#Housing and pasture`,
`lat.md/land-water.md#Leases`, `lat.md/machinery-labor.md#Inputs and upkeep`,
`lat.md/tool-catalog.md#Field and animals`, `lat.md/tool-catalog.md#Markets and logistics`).
Livestock mutation tools are advertised only once a herd exists
(`lat.md/tool-catalog.md#Field and animals`), but the *acquisition* tool must be
expressible from the published schema before any herd exists.

## What works now

- `buyLivestock` (`src/farmbench/tools/livestock/registry-livestock-sales.ts`) is a
  real, settled mutation: it resolves `speciesId` from the animal catalog, posts a
  balanced `livestock`/`cash` ledger entry, creates an `H-002`-style herd with
  `feedReserveKg: 0`, `healthPct: 100` and the chosen `housing`, appends a `purchase`
  movement and genetics records. Catalog `sheep` is $250/head with cap 80 and
  products `["lamb","wool","manure"]` (`src/farmbench/catalog/data/animals/animals.json`).
- FIXED (v1 F1): `order_input` now de-duplicates same-day notice ids. The ETA notice
  is built with `uniqueNoticeId(...)` (`src/farmbench/tools/registry/inputs.ts:268`,
  helper at `src/farmbench/core/ids.ts:116`), so two orders on one rationed day no
  longer crash the next tick.
- FIXED (v1 F2): the provider-facing `buy_livestock` schema now exposes the real
  handler arguments. `fallbackArgKeysFor` merges `COMMON_TOOL_ARG_KEYS`
  (`src/farmbench/tools/input-schema-fallbacks.ts:24,145-151`) — which contains
  `species`, `speciesId`, `head`, `headCount` — into every generated fallback schema;
  `fallbackInputSchema` is used as the advertised `inputSchema`
  (`src/farmbench/tools/registry.ts:224-228,343-346`).
- `manage_pasture assign|cut|status` and `lease_pasture` mutate real state
  (`src/farmbench/tools/registry/field-work.ts:848`,
  `src/farmbench/tools/registry/leases.ts`); home-grown hay is a genuine ration input
  (`lat.md/crops.md#Forage enterprise`).

**Fixed-seed probe (seed 1):** `buy_livestock {species:'sheep', head:20, housing:'range'}`
→ `OK H-002, costCents 500000, pricePerHead 25000`. Two same-day
`order_input {product:'sheep-mineral'|'hay', quantity:100}` calls → both `OK`
(distinct order ids `PO-000003`/`PO-000004`, distinct notice ids), and the following
`end_phase` cascade to day 2 succeeds. Introspecting `providerVisibleTools()`
shows `buy_livestock.inputSchema.properties` now includes `species`, `speciesId`,
`head`, `headCount`. `manage_pasture assign F-001 acres 10` → `OK pastureAcres 10`.

## What is broken or missing now

1. **Housing capacity is still not consulted at purchase (F14, S3).**
   `buyLivestock` uses the flat `HERD_CAPACITY_CAPS.sheep = 80`
   (`src/farmbench/tools/livestock/registry-livestock-sales.ts:595,665,672`) and
   returns `HOUSING_CAP_EXCEEDED` on that cap alone. The documented
   `checkHousingCapacity` (`src/farmbench/engine/housing.ts:334`) is invoked only by
   the housing tools (`src/farmbench/tools/registry/housing.ts:240,358,452`). A farmer
   can still buy 80 sheep with zero buildings.
2. **`lease_pasture` does not create grazable acres.** Stocking effects read
   `field.pastureAcres`, which only `manage_pasture assign` writes
   (`src/farmbench/engine/livestock-tick.ts` pasture branch). A lease without an
   assignment yields no stocking effect; the result does not surface an enabling note.
3. **Opening state has no sheep or working dog**, so acquisition is mandatory and
   the schema fix (F2) is load-bearing rather than cosmetic
   (`src/farmbench/engine/scenario.ts`).

## Exact fixes

- Call `checkHousingCapacity(state, housingId, head)` (or the range/pasture
  equivalent) from `buyLivestock`; attach an `enablingTool` to a capacity rejection
  instead of relying solely on `HERD_CAPACITY_CAPS`
  (`registry-livestock-sales.ts:665-672`, `housing.ts:334`).
- Make `lease_pasture` write `field.pastureAcres` on the leased parcel, or name
  `manage_pasture` as an enabling tool in its result.
- Keep a regression test asserting two same-day `order_input` calls and a native
  `buy_livestock {species,head}` call both survive through the next tick (the
  `uniqueNoticeId` / `fallbackArgKeysFor` paths).
