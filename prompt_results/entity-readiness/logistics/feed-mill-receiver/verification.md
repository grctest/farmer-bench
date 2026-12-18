# Verification — feed-mill receiving destination (`feed_mill`)

## What was verified

Every material claim in this pack carries one evidence class: **source-verified** (read from current `src/`), **committed-artifact** (a checked-in catalog/JSON value), **runtime-probed** (from an executed run) or **historical** (an earlier audit or prompt note).

This is a source-only audit. No `bun test`, no full check chain, no fixed-seed dispatcher probe and no live model provider were run. **Runtime behaviour was not re-probed**; no claim of dispatcher success, profitability or a completed hauling season is made. A fixed-seed public-dispatcher probe would have required explicit operator authorization, which was not given.

## Persona, seed and scope

| Item | Value |
|---|---|
| Fixed seed | 3 (published profitable reference seed, recorded for comparability only) |
| Ruleset | `realism_v1` (standard) |
| Opening scenario | default opening farm from run creation; no preconfigured feed-mill enterprise |
| Horizon | 365 crop days / 4 phases per day / 1,460 ticks |
| Probe | None — runtime behaviour not re-probed |

Seed 1 profitability and generic reference profitability are explicitly **not** used as evidence that this entity works.

## Source and corpus inspected

Shared design corpus read first: all non-test Markdown directly under `lat.md/` relevant to this entity — `marketing-channels.md` (Elevator and freight), `catalog-domains.md` (Operations catalogs), `events-markets.md` (Supply shocks and competitors), `finance.md` (Ledger, Night settlement), plus the implementation map `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, and the clock/work-order context in `simulation.md` and `scheduler.md` — together with root `README.md` and `CHANGELOG.md`. Directories `lat.md/tests/**` and `lat.md/.cache/**` were excluded.

Pack-specific current source inspected (all **source-verified** unless noted):

- `src/farmbench/tools/registry/logistics.ts` — `receivingCapacityBu`, `remainingReceivingBu`, `receivingDestinationCapacities`, `canonicalDeliveryDest`, `CANONICAL_DELIVERY_DEST`, `bookedDeliveryBu`, `competitorQueueBuForDay`, `haulDistanceKm`/`HAUL_DISTANCE_KM`, `deriveBuyerTerms`, `BUYER_BASIS_CENTS_PER_STANDING_POINT`, `ELEVATOR_DAILY_BU_CAP`, `rankHaulDestinations`, `scheduleHaulBooking` (advisory), `getElevatorMatrix.invoke`, `haul_load.invoke`, `schedule_delivery.invoke`, `settle_elevator.invoke`.
- `src/farmbench/catalog/data/grain-handling/receiving.json` — per-buyer receiving bands (**committed-artifact**).
- `src/farmbench/catalog/data/markets/markets.json` — channel rows (**committed-artifact**); no `feed_mill` channel.
- `src/farmbench/catalog/data/products/manifest.json` — `feed_mill` is an input supplier, not a receiving channel (**committed-artifact**).
- `src/farmbench/engine/elevator.ts` — `buildSettlementTicket`, `elevatorSettlementTicketId`, `persistElevatorSettlement`, `settlementCashReconciliation`, `applyReputationTermsToSettlement`, `destinationRealizedPriceCents`, `elevatorSettlementCents` (advisory).
- `src/farmbench/engine/market-sale-paths.ts` — `settledLotPriceCents`, `gradeDiscountFromPriceCents`, `bushelOnlyLotBlock`.
- `src/farmbench/engine/market-system.ts` — `futuresSettlementEntries` (live at close/expiry; not on the feed-mill grain path).
- `src/farmbench/engine/markets.ts` — `sellSpotLot`, `marketPrice`.
- `src/farmbench/engine/crop-haul.ts` — `applyHaulWorkOrder` (Night haul completion, received-lot idempotency, booking consumption).
- `src/farmbench/engine/crop-completion.ts` — `haul_grain` branch delegating to `applyHaulWorkOrder`.
- `src/farmbench/engine/scoring.ts` — `computeNav`, `collectRawSums` (inventory valued once), forced-liquidation haircuts.
- `src/farmbench/runner/dispatcher.ts` and `lat.md/tools.md` — dispatcher idempotency and round-budget context.
- `src/farmbench/tools/registry.ts` — `TOOL_REGISTRY` assembly including `logisticsToolEntries`.
- `src/farmbench/tools/registry/machinery-logistics.ts` — inspected; concerns fuel delivery, not the grain receiving seam.

## Probes

None. No dispatcher probe was authorized, so every dynamic path is marked **not re-probed**. Source inspection proves registration, wiring and arithmetic; it cannot prove that a seeded dispatcher path succeeds.

## Prior-report treatment

The prior report in this folder was read as a historical lead only. Its three findings (`FM-RIVAL-OCCUPANCY`, `FM-NO-MATRIX-ROW`, `FM-PROVISIONAL-BAND`) were independently re-derived from today's source and all three reproduce; see the "Resolved since prior audit" section of [findings-and-fixes.md](findings-and-fixes.md). No prior claim was treated as current-status evidence.

## Evidence classes used

| Class | Used for |
|---|---|
| source-verified | registry entries, handlers, gates, capacity/ranking arithmetic, settlement and NAV wiring |
| committed-artifact | `receiving.json` bands and provenance, `markets.json` channel list, `products/manifest.json` supplier row |
| runtime-probed | nothing in this pack (probe not authorized) |
| historical | prior finding IDs and the prompt's post-remediation notes |

## Limits

- Source-derived arithmetic proves the `remainingReceivingBu` / booking-gate mismatch and the absent channel row, but cannot prove a dispatcher run succeeds or that a second truck actually reaches an open receiver.
- Economic conclusions are arithmetic over published catalog/engine constants (6,000 bu/day band, 24 km provisional distance, 2c/standing-point basis), not a profitable seed.
- The 6,000 bu/day band's low-confidence provenance is a documented estimate; no calibrated throughput source was supplied.
- Findings are reported without modifying source, tests, catalogs, configuration or `lat.md/`.

Back to the [pack index](README.md).
