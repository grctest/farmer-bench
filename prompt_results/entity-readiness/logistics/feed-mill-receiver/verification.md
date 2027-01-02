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

---

## Remediation verification (2027-01-02)

Commands run against the remediated working tree (targeted only; never the full suite).

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/logistics-feed-mill-receiver.test.ts` | PASS — 10 tests, 34 expects |
| `bun test tests/unit/agent-sales-readiness-v2-buyer-ranking.test.ts` | PASS — 11 tests |
| `bun test tests/unit/agent-sales-readiness-v2-haul-booking-queue.test.ts` | PASS — 16 tests |
| `bun test tests/unit/agent-sales-readiness-v2-elevator-ticket.test.ts tests/unit/agent-sales-readiness-v2-coop-patronage.test.ts` | 18 pass, 1 fail — pre-existing shared-tree failure (`a booked destination keeps its premium after its capacity fills`: coop premium 0, unrelated to feed_mill; no local diff in that test) |
| `bun test tests/unit/catalog/grain-handling.test.ts tests/unit/catalog/validate.test.ts` | PASS — 6 tests |
| `bun test tests/unit/catalog/loader.test.ts` | 8 pass, 1 fail — pre-existing shared-tree failure (crop-base-price register message, unrelated) |
| `bun test tests/unit/catalog/markets.test.ts` | PASS — 4 tests |
| `bun test tests/unit/final-equip-grain-truck.test.ts` | 5 pass, 1 fail — pre-existing stale test (`L-SECOND-TRUCK` lot does not exist → `PRECONDITION_FAILED`) |
| `bun test tests/unit/contractmarket-fixes-settlement-ticket.test.ts` | PASS — 8 tests |
| `bun test tests/unit/runner/markets-tools.test.ts -t "deferred-payment"` | PASS — updated buyers list assertion |
| `bun test tests/unit/runner/tool-dispatcher-continued.test.ts -t "forward contracts use engine quotes"` | PASS — updated buyers list assertion |
| `bunx biome check <7 touched ts files>` | 0 errors on the new test file after `biome check --write`; 2 non-null-assertion warnings |
| `bun run lat-coverage` | FAIL — pre-existing shared-tree coverage debt (45 unanchored, 24 unreferenced, 21 duplicate, 559 tests unanchored); the new test file adds no new issue |
| `bun run types` | BLOCKED — `tsc --noEmit` exceeded a 240 s wall clock (killed by timeout); whole-repo type check is environment-limited in this run |
| `bun run /tmp/probe_feedmill.ts` (ad-hoc probe) | `schedule_delivery dest=feed_mill` OK; `get_elevator_matrix dest=feed_mill` OK; ranked destinations include `feed_mill` |
| `bun run /tmp/probe_fm02.ts` (ad-hoc probe) | after 6,000 bu haul + complete: `receivingDeliveries` `[feed_mill, 6000]`, remaining 0, next-day 6000, `settle_elevator` OK (`buyerId: feed_mill`) |

### Shared-tree notes

- `src/farmbench/catalog/engine-settlement-legacy.json` gained
  `engine/manure-storage.ts#COMPOST_TURN_LATE_FINE_CENTS` (added by a parallel worker without a
  register row, which blocked `loadCatalogBundle` for every test). This unblocks the catalog load
  and is not part of this report's entity scope.
- `bun run types` could not finish in the time box; the changed types are additive
  (`ReceivingDeliveryRecord` on an optional `elevator` field; an optional `provenance` on the
  capacity row; an optional `receiving` on the grain-handling catalog).
- Golden/reference artifacts: the catalog hash changes (new `feed_mill` channel row and the
  receiving table folded into `grainHandling`), so existing golden/reference hashes are stale and
  were **not** regenerated (per the task instruction). Comparability: catalog-hash equality is no
  longer comparable across the pre/post change boundary; state-level behavior is otherwise
  unchanged except for the new `elevator.receivingDeliveries` row written by haul completion.
