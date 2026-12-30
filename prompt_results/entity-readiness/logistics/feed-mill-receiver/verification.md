# Verification

Source re-verification on 2026-12-29 against the current `src/`, `lat.md/` and catalog tree.
No runtime probe (`bun test`, dispatcher run or model provider) was executed.

## Method

1. Read the focal design docs: `lat.md/marketing-channels.md#Elevator and freight`,
   `lat.md/catalog-domains.md#Operations catalogs`,
   `lat.md/events-markets.md#Supply shocks and competitors`,
   `lat.md/finance.md#Ledger`, plus `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`,
   `lat.md/tools.md`, root `README.md` and `CHANGELOG.md`.
2. Re-derived the live path from `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:168` imports
   `logisticsToolEntries`) through the handlers, engine mutations, Night callers, observations,
   ledger and scoring.
3. Checked concrete source facts, not prior report claims:
   - `receiving.json` row and `BUYER_RECEIVING_CAPACITY_BU` mapping;
   - `markets.json` channel list (no `feed_mill` row);
   - `rankHaulDestinations` channel filter and capacity filter;
   - `schedule_delivery`/`haul_load`/`settle_elevator` destination handling;
   - `buildSettlementTicket`, `destinationRealizedPriceCents`, `computeNav`, `settledLotPriceCents`;
   - `applyDeliveryWindowMisses` and the competitor arena queue helpers.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/tools/registry/logistics.ts#receivingCapacityBu` | yes | yes | yes | 6 |
| `src/farmbench/tools/registry/logistics.ts#remainingReceivingBu` | yes | yes | yes | 5 |
| `src/farmbench/tools/registry/logistics.ts#canonicalDeliveryDest` | yes | yes | yes | 13 |
| `src/farmbench/tools/registry/logistics.ts#rankHaulDestinations` | yes | yes | yes | 8 |
| `src/farmbench/engine/elevator.ts#buildSettlementTicket` | yes | yes | yes | 13 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 48 |
| `src/farmbench/engine/market-system.ts#futuresSettlementEntries` | yes | yes | yes | 9 |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes | 32 |
| `src/farmbench/tools/registry/logistics.ts#receivingDestinationCapacities` | yes | yes | yes | 2 |

## Source files cited

- `src/farmbench/tools/registry/logistics.ts`
- `src/farmbench/tools/registry/machinery-logistics.ts`
- `src/farmbench/engine/elevator.ts`
- `src/farmbench/engine/market-sale-paths.ts`
- `src/farmbench/engine/market-system.ts`
- `src/farmbench/engine/markets.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/crop-haul.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/catalog/data/grain-handling/receiving.json`
- `src/farmbench/catalog/data/markets/markets.json`

## Catalog references

- `src/farmbench/catalog/data/grain-handling/receiving.json` — 7 receiving rows; `feed_mill` at
  line 26 (`capacity_bu_per_day: 6000`), provenance `estimate/low`.
- `src/farmbench/catalog/data/markets/markets.json` — 9 channels, none `feed_mill`.
- `src/farmbench/catalog/data/products/manifest.json:102` — `feed_mill` is an input supplier
  product, not a grain market channel.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/marketing-channels.md#Elevator and freight` | yes |
| `lat.md/catalog-domains.md#Operations catalogs` | yes |
| `lat.md/events-markets.md#Supply shocks and competitors` | yes |
| `lat.md/finance.md#Ledger` | yes |

## Re-verification results

- Anchors checked: 9; missing: 0; zero-caller: 0; unexported: 0.
- `feed_mill` receiving row: present; distinct key; 6,000 bu/day; not caller-overridable.
- Canonical mapping: `feed_mill → feed_mill`; bookings/hail/settlement use the key once.
- Free capacity: matches the booking gate for the current day; rival occupancy is included for
  shared-elevator keys (prior L-02 not reproduced); delivered volume is not deducted (FM-02).
- Ranking: `feed_mill` absent from `rankHaulDestinations`; explicit `dest=feed_mill` preview is
  rejected (FM-01); explicit booking/haul by name still works.
- Settlement: once-only freight/handling/proceeds and one NAV count; no feed-mill premium/basis
  because the channel is missing (FM-01).
- Runtime: not re-probed (declared audit parameters only, see README).
