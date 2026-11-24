# Stage 2 — Processor path (v4)

**Intended behavior (lat.md).** Delivery slots against finite daily capacity, commission schedules, weight-graded/spent-hen prices and engine welfare floors (`lat.md/livestock-systems.md`).

**Works now (v3 PA-9 fixed).** `send_to_processing` settles layers at spent-hen per head and feedlot/swine/broiler at dressing-weighted carcass value, never cull-cow value for a layer (`src/farmbench/tools/registry/markets.ts:1484-1506`). It now calls `processorDeliveryAcceptance` (`markets.ts:1081-1110`) and reports `deliveryAcceptance` with `accepted`, `priceMultiplier`, `reasons` and `nextSlotDay` (`:1193-1197`). Seed-1 probe: 5 fresh feedlot head → payout 748,462 c, `payoutBasis: "graded carcass at 62% dressing per head"`, `welfareScore: 84`, `remainingToday: 495`.

**Broken / missing.** The 500-head/day capacity (`src/farmbench/engine/livestock-processing.ts:29`) still never binds (PA-8). The processor path still bypasses the arrival standstill enforced by `auction`/`processor_delivery` (PA-3, probe-confirmed) and books a receivable instead of immediate cash. Caller weight overrides on the secondary `processor_delivery` path remain (`registry-livestock-depth.ts:436-439` region).

**Exact fixes.** Add the arrival guard, scale capacity to state, remove caller weight overrides, and offer a priced early-settlement factor.
