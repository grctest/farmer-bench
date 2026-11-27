# Stage 7 — Repair and parts — Row-crop tractor (300 hp) (`row_crop_tractor_300`)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: downtime 2/4 + 0/5/2 − express − yard, floor 1 | `engine/machinery.ts#repairDowntimeDays:824, #repairPartsDelayDays:810` |
| source-verified: express 1.5× quote | `engine/machinery.ts#repairQuoteCents:855, #REPAIR_EXPRESS_MULTIPLIER:807` |
| source-verified: NAV gain − cash charge | `engine/machinery.ts#repairNetNavCents:912` |
| source-verified: auction 3% + 15,000¢, ±10% noise, 4%/yr floor 0.4, relist 7,500¢ | `engine/machinery.ts#auctionSettlement:1711, #auctionRealisedGrossCents:1560, #AUCTION_RELIST_COST_CENTS` |
| source-verified: lien release gate on sale/auction | `tools/registry/machinery.ts#sell_machine:1493, tools/registry/machinery-auction.ts:164` |
| source-verified: yard skill/crew gate | `tools/registry/machinery-repair.ts#repairToolEntries:45` |
| source-verified: shop parts/lead seam | `engine/shop.ts#SHOP_PARTS` |

## Full implementation trace

**Public tool/action.** `repair_machine` (`machinery-repair.ts:45`), `schedule_maintenance`, optional shop job.

**Schema/registration.** One repair entry; closed schema admits express/yard/vendor/parts flags and worker id.

**Availability.** Cash, parts and worker skill gates are handler-side; `hasSpareParts` sets `partsStatus`.

**Engine mutation.** `repairDowntimeDays` = 2/4 + 0/5/2 − 1 express − 1 yard, floored at 1; `repairQuoteCents` applies 1.5× for express; `repairNetNavCents` = value gain − cash charge; condition writes route through `withRecomputedResale`.

**Scheduler/Night.** `completeReadyRepairs` (`machinery-system.ts`) restores readiness at `readyTick`; yard repair requires a spare-parts lot and skill ≥0.5 worker for 4 crew-hours.

**Observation.** Repair quotes and downtime are returned in tool data and notices.

**Ledger/NAV/invariants.** NAV debits the true cost once via the changed resale and cash posting.

## Conclusion

Quote, downtime, parts delay and NAV consequence are state-derived and live. Fully functional.

Evidence class: source-verified (current `src/`). No dispatcher probe, no `bun test`, no live provider. Runtime success is not claimed.
