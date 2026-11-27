# Findings and fixes — outlet-grading-arbitrage farmer

Ranked Critical / High / Medium / Design. Prose only; nothing changed in the tree.

## Medium — raw crop lots with an active residue hold are not blocked by `sell_spot`

**Evidence (source-verified):** `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` (`:437-499`) is the authoritative state-derived hold/residue/traceability gate, but its only callers are `engine/community.ts:354` and `tools/registry/community.ts:1267` (donation/neighbour consumption). `tools/registry/markets-tool-sell-spot.ts` has no hold/residue reference. Graded lots are covered by `market-channels.ts#gradedLotSaleGate` (`:636-652`) and elevator settlement calls `assertLotSaleable` (`logistics.ts:1359`); a raw inventory lot therefore has an outlet with no gate.

**Impact:** the persona can route the same held lot through `sell_spot` and collect cash while the hold remains active — a withdrawal-parity breach.

**Fix:** call `lotConsumptionBlock(lot, state.clock, {seed: context?.seed})` in `markets-tool-sell-spot.ts#sellSpotToolEntries` immediately after lot resolution (near `:119-127`), mapping its `code` to the agent-visible rejection (`RESIDUE_HOLD_ACTIVE` is already registered in `tools/tool-codes.ts`). Consider a shared `assertLotSaleableWithHold` seam in `food-safety.ts` so elevator, direct, spot and processing all consume one predicate. Add a test that files a residue hold and asserts identical rejection from all four outlets.

## Medium — moisture shrink is elevator-only; other outlets gate but do not dock

**Evidence (source-verified):** `engine/elevator.ts:229-253,338-381` applies shrink and moisture-spread dockage to price. `tools/registry/market-channels.ts:610-629` calls `assertLotSaleable` as a severe-moisture *gate* but `engine/market-sale-paths.ts#settledLotPriceCents` (interface `:169-182`, body `:205-320`) has no moisture term. No moisture dockage appears in `direct-channels.ts`, `flower-quality.ts`, or `value-added-processing.ts` (source-verified absence).

**Impact:** a wet lot just below the severe threshold pays a dry-lot price outside the elevator — the cross-outlet premium the persona seeks.

**Fix:** add a state-derived `moistureDockPerUnitCents` input to `market-sale-paths.ts#settledLotPriceCents`, computed by one shared helper alongside `elevator.ts#moistureShrinkPct`, and call it from `market-channels.ts:933`, `markets-tool-sell-spot.ts:522` and `markets-specialty.ts:1299`. Keep florist/processing paths gated by lot unit but apply the same dock to any moisture-bearing lot.

## Design — redirect route is advisory and silent with no lots

**Evidence (source-verified):** `tools/registry/market-sale-redirect.ts#cropSaleRedirectFor:43-55` returns `OK` with `sell_spot`/`sell_direct` when there are no lots or no named lot unit. This matches `lat.md/marketing-channels.md#Unit-aware crop sale routing`, so it is by design, but an agent may read `OK` as acceptance.

**Fix:** include an explicit `advisoryOnly:true` and `requiresLotCheck:true` field in the redirect payload, and document it in the tool description.

## Verified guards (not findings)

- One canonical grade table, aliased not duplicated (`grade-discounts.ts:21,82`; `market-sale-paths.ts:140-142`).
- Payable price = `min(booked value, graded market quote)`, zero quote pays zero (`market-sale-paths.ts:212-280`).
- Bushel-only gate reused across spot, elevator, drying, quotes and direct channels (`bushelOnlyLotBlock` call sites).
- Direct channels reject unaccepted grades (`market-channels.ts:576-588`).
