# Stage 2 — Acquisition

## Intended behaviour

The agent buys a sheep flock (and optionally guardian dogs), orders feed/minerals,
assigns pasture and checks housing headroom. Design intent:
- `lat.md/livestock-systems.md#Housing and grazing` — `checkHousingCapacity` gates
  headroom; `lat.md/community-welfare.md#Housing and pasture` — housing type and
  stocking pressure set health/predation bands.
- `lat.md/tool-catalog.md#Field and animals` — livestock mutation tools are
  advertised once a herd exists; `lat.md/tool-domains.md#Schema fallbacks` —
  generated schemas must expose handler arguments.
- `lat.md/marketing-channels.md` / `lat.md/events-markets.md` — input prices and
  supply shocks shape cost.

## What works now (verified)

- **F2 FIXED.** The advertised `buy_livestock` schema now includes `species`,
  `speciesId`, `head` and `headCount` through `fallbackArgKeysFor` merging
  `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:24,148`).
  Seed-1 probe: `buy_livestock {species:'sheep',head:20,housing:'range'}` → `OK
  H-002`, `costCents 500000`, and the published schema lists all four keys.
- **F14 FIXED.** `buyLivestock` now calls `checkHousingCapacity` when a housing id
  is known (`src/farmbench/tools/livestock/registry-livestock-sales.ts:849-866`)
  and otherwise applies `HERD_CAPACITY_CAPS` (`:728`). `canonicalSpeciesId` maps
  `dog` → `guardian_dog` (`:785`).
- **F15 FIXED.** Purchases accept `adult`/`ageDays`/`daysSinceBirth`
  (`registry-livestock-sales.ts:874-884`), so an agent can buy breeding-age ewes.
- **F1 FIXED.** Two same-day `order_input` calls settle with distinct notice ids
  via `uniqueNoticeId`; seed-1 probe: `PO-000005` and `PO-000006` both `OK`, tick
  advanced cleanly.
- Input delivery materialises a real inventory lot: seed-1 probe showed
  `L-PO-000003:hay:2000` in state inventory after a few days.
- Guardian dogs are now a real catalog species
  (`src/farmbench/catalog/data/animals/animals.json:131-147`, 40000¢/head),
  purchasable as `species:'dog'` → `guardian_dog`.

## What is broken or missing now

- **N3 (S2, NEW — see findings-and-fixes.md):** a bought herd arrives with
  `feedReserveKg: 0` and `waterReserveL: 0` and no paddocks are seeded in a
  standard opening. With a one-to-two-day input-delivery lag and a 5.5%/tick
  shortfall mortality, a 20-head flock loses ~25% on day 1 and is extinct by day
  6 unless the agent delivers physical feed before the first tick. This makes
  acquisition immediately time-critical in a way the tool descriptions do not
  disclose.
- **F16 (S3, still-open):** the forage budget (`manage_forage`) is advisory only
  and does not constrain winter ration consumption
  (`src/farmbench/engine/forage.ts:610,657,669`).
- Processor capacity is enforced only in `send_to_processing`
  (`src/farmbench/tools/registry/markets.ts:1438-1469`); `process_livestock` is a
  separate on-farm lot-minting path with no daily slot gate.

## Exact fixes

1. Seed a small starting feed/water reserve on `buyLivestock` (or gate the
   purchase on an already-allocated pasture/inventory lot) so a new flock is not
   guaranteed to lose head before the first delivery; see N3 fix in
   `findings-and-fixes.md`.
2. Add `pastureAcres` to the `buy_livestock` result data and name
   `manage_pasture action:'assign'` as the enabling tool when `housing:'range'`
   is chosen with no assigned pasture.
3. Restate the forage budget as a constraint or relabel it "advisory forecast" in
   both the tool description and `lat.md/crops.md#Forage enterprise`.
