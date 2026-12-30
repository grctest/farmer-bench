# Stage 1 — Catalog identity

## Scope

The `feed_mill` receiving row loads with its own band from the receiving catalog; a caller-supplied
capacity is rejected.

## Verdict

**Partially functional (source-verified).**

- The receiving row exists: `src/farmbench/catalog/data/grain-handling/receiving.json:26-29`
  declares `buyer_id: "feed_mill"`, `receiving_key: "feed_mill"`, `capacity_bu_per_day: 6000`.
- `logistics.ts` builds `BUYER_RECEIVING_CAPACITY_BU` directly from that file
  (`src/farmbench/tools/registry/logistics.ts:126-138`) and `receivingCapacityBu` returns the
  published band for `feed_mill` when the grain-handling profiles exist
  (`src/farmbench/tools/registry/logistics.ts:142-153`).
- No caller capacity is accepted: `schedule_delivery`'s schema has `additionalProperties: false`
  and its handler reads only `dest`/`deliveryDay`/`bushels|qty`
  (`src/farmbench/tools/registry/logistics.ts:1371-1465`). `receivingCapacityBu` takes only
  `(catalog, dest)`.
- Gaps: the band is a low-confidence provisional estimate (L-01) and `receiving.json` is not part
  of the validated catalog bundle (FM-05); `feed_mill` has no market-channel row, so it is a
  receiving key but not a ranked buyer (FM-01 — see [04-ranking.md](04-ranking.md)).

## Evidence matrix

| Item | Evidence |
|---|---|
| Public tool | `schedule_delivery` (phase M/A/E), `get_elevator_matrix` (phase `*`) |
| Handler | `src/farmbench/tools/registry/logistics.ts#schedule_delivery` invoke (line 1371); `#get_elevator_matrix` invoke (line 846) |
| Mutation | `state.scheduled` receives a `kind: 'delivery'` row keyed by `productId: canonicalDeliveryDest(dest)` |
| Night caller | `applyDeliveryWindowMisses` (`src/farmbench/engine/market-system.ts:1049`) consumes missed bookings once; no Night band recompute |
| Observation | `get_elevator_matrix.receivingDestinations` publishes `{dest, capacityBu, remainingBu}` for `feed_mill` |
| Ledger effect | none at catalog/booking layer |
| Exact source symbol | `receivingCapacityBu` (`src/farmbench/tools/registry/logistics.ts:142`) |
| Evidence class | `source-verified`; catalog row is `committed-artifact` |

## End-to-end trace

1. `logistics.ts` statically imports `receiving.json` (`line 3-5`).
2. `BUYER_RECEIVING_CAPACITY_BU` maps `receiving_key → capacity_bu_per_day` (`lines 130-137`), so
   `feed_mill → 6000`.
3. `receivingCapacityBu(catalog, 'feed_mill')` returns the published 6000 while
   `catalog.grainHandling.profiles.length > 0`; otherwise it falls back to
   `ELEVATOR_DAILY_BU_CAP` (5000) only when the key is absent (`lines 142-153`).
4. `schedule_delivery` canonicalises the caller's `dest` and compares
   `already + npcBooked + bushels > capacityBu` using that catalog value
   (`lines 1418-1447`). A caller cannot supply or override the band.
5. `get_elevator_matrix` reports the same value in `receivingDestinations`
   (`lines 974-1004` via `receivingDestinationCapacities`, `lines 186-201`).

## Assessment

- **Exposed:** free capacity for `feed_mill` is disclosed in `receivingDestinations`, but not in
  `destinations[]` (ranking) — partial.
- **Effective:** band derives from catalog JSON and state, never a caller label — passes.
- **Defect:** the raw JSON import bypasses the catalog bundle's schema/provenance validation, and
  the row is explicitly provisional (L-01, FM-05).
