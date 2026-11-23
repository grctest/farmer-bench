# Stage 5 — Relist cost

After a failed reserve, the relist tool must be reachable and must actually charge the fee. This stage works. `relist_machine_auction` (`src/farmbench/tools/registry/machinery-auction.ts:284`) is exposed, validates the `not_sold`→`relisted` transition, checks cash, posts a real `contractor_expense`/cash entry, and accumulates `relistCostCents`. The seed-1 probe saw cash fall by exactly 7,500 and a subsequent settle succeed with a lower reserve.

## What works

- `relist_machine_auction` is the third entry in `auctionToolEntries` (`machinery-auction.ts:284-374`), spread into `machineryToolEntries` (`registry/machinery.ts:581`) and the canonical registry (`registry.ts:162`). The seed-1 `listTools({phase:'morning'})` probe reported it EXPOSED, and its fallback schema includes `listingId` and `reservePriceCents` (`input-schema-fallbacks.json`), so a typed caller can invoke it. [[lat.md/tool-catalog#Tool catalog#Machinery and labor]]
- The handler refuses anything but `not_sold` with `AUCTION_STATE` (`:300-310`), validates an optional replacement reserve (`:311-327`), refuses when `AUCTION_RELIST_COST_CENTS > cashCents` with `INSUFFICIENT_CASH` (`:328-334`), and posts a balanced 7,500 debit to `contractor_expense` plus credit to cash (`:335-352`). It accumulates `relistCostCents` on the listing (`:353-360`).
- `AUCTION_RELIST_COST_CENTS = 7_500` (`src/farmbench/engine/machinery.ts:886`) has live production callers only in this tool (`:328,332,343,348,359,368`) and is exercised by `machinery-configuration-uptime.test.ts:855-881`.
- Seed-1 probe: after a failed reserve, `RELIST OK status relisted relistCostCents 7500 reservePriceCents 1`; cash 9,055,000 → 9,047,500 (−7,500 exactly); the following settle sold at the engine quote. The committed test asserts the same fee and the final `cashBefore − AUCTION_RELIST_COST_CENTS + proceedsCents` identity (`:860-881`).

## What is broken or missing for an AI agent

- **The relist cost is invisible until paid.** No observation, alert or quote mentions the 7,500 fee (`buildObservation` has no auction view, `observe.ts:895`); the agent only discovers it in the relist result. A high first reserve silently commits the persona to this fee. [[lat.md/tools#Observations]]
- **No relist count or cap.** `relistCostCents` accumulates without bound (`:358-359`); nothing limits how many times an agent can pay to re-list a machine whose hammer never clears its chosen reserve, so a misconfigured reserve can drain cash in a loop. There is no `maxRelists` seam in `state.machineAuctions` (`state/types.ts:466-467`). [[lat.md/state-seams#Field and records]]
- **Relist cost is booked to `contractor_expense`** (`:341`), a generic bucket; it is not attributed to the machine or listing beyond `relistCostCents` on the listing, so a nightly cost report cannot tie the fee to the auction that caused it.

## How to fix

- Include `relistCostCents` and `AUCTION_RELIST_COST_CENTS` in the Stage-1 auction view/quote tool so the agent prices the failure path before setting a reserve.
- Add a bounded `relistCount` to `MachineAuctionListingState` (`state/foundation-seams.ts:412`) and refuse relists past a published cap with a domain rejection carrying `enablingTool:'settle_machine_auction'` (lower the reserve instead).
- Attribute the fee to a dedicated `auction_expense` account or include `listingId`/`machineId` in the effect memo so cost reporting reconciles to the auction.

## Evidence

Source-verified: `machinery-auction.ts:284-374` (all lines above), `registry/machinery.ts:581`, `registry.ts:162`, `machinery.ts:886`, `state/types.ts:466-467`, `state/foundation-seams.ts:412`, `input-schema-fallbacks.json`, `tests/unit/engine/machinery-configuration-uptime.test.ts:855-881`. Seed-1 probe: relist fee −7,500 cash, `relistCostCents 7500`, subsequent sale settled. [[lat.md/tool-domains#Schema fallbacks]] [[lat.md/tools#Observations]]
