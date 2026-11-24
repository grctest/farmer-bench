# Stage 5 — Cull outlets (v4)

**Intended behavior (lat.md).** Cull/meat animals route to processor slots (finite capacity, commission, weight grades) or auctions (bid spread, fees), with hard sale gates on both (`lat.md/livestock-systems.md`, `lat.md/marketing-channels.md`).

**Works now.** `send_to_processing` settles graded carcass/spent-hen value and now calls `processorDeliveryAcceptance` with engine-derived welfare/weight checks, returning `deliveryAcceptance` in the result (`src/farmbench/tools/registry/markets.ts:1081-1110,1193-1197`; seed-1 probe shows accepted with `remainingToday: 495`). The auction path wires standstill, quarantine, withdrawal, fee schedule and a **clamped** bid spread (`src/farmbench/tools/livestock/registry-livestock-depth.ts:304-358`); this is the same fix recorded for PA-2 in the processing/auction audit. `process_livestock` mints cull/meat lots and `sell_product` settles them with caller-price rejection.

**Broken / missing.** Fee and bid-spread mechanics remain auction-only; cull and processor outlets settle at flat catalog cull value or carcass value with no comparable fee preview (DCR-08). Processor capacity (500 head/day, `src/farmbench/engine/livestock-processing.ts:29`) never binds at realistic herd sizes. `send_to_processing` still books a 14-day receivable and skips movement certificates (DCR-14). The `process_livestock → sell_product` chain is now hinted by `enablingTool` on the collect rejection (`registry-livestock.ts:609-622`) but remains two steps.

**Exact fixes.** Unify outlet settlement through one `cullSettlementCents` seam, scale capacity to state, wire movement helpers into processing, and add `enablingTool` to the cull-sale rejection.
