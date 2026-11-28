# Findings and fixes — outlet-grading-arbitrage farmer (re-audit 2026-11-28)

Severity-ranked Critical / High / Medium / Design. All fixes are prose proposals; nothing in the tree was changed. Every finding was re-verified against the current source this pass. **No prior finding has been fixed — all three remain open.**

## Medium — raw crop lots with an active residue hold are not blocked by `sell_spot` (OPEN)

**Evidence (source-verified):** `src/farmbench/engine/food-safety.ts:438` `lotConsumptionBlock` is the authoritative state-derived hold/residue/traceability gate, but a fresh call-site search this pass found its only callers at `engine/community.ts:354` and `tools/registry/community.ts:1267` (donation/neighbour consumption). A grep of `tools/registry/markets-tool-sell-spot.ts` found no hold/residue/withdrawal reference. Graded lots are covered by `market-channels.ts#gradedLotSaleGate`; elevator settlement calls `assertLotSaleable`; a raw inventory lot therefore has one outlet with no gate.

**Impact:** the persona can route the same held lot through `sell_spot` and collect cash while the hold remains active — a withdrawal-parity breach.

**Fix:** call `lotConsumptionBlock(lot, state.clock, {seed: context?.seed})` in `markets-tool-sell-spot.ts` immediately after lot resolution, mapping its `code` to the agent-visible rejection (`RESIDUE_HOLD_ACTIVE` is already registered). Consider a shared `assertLotSaleableWithHold` seam in `food-safety.ts` so elevator, direct, spot and processing use one predicate. Add a test that files a residue hold and asserts identical rejection from all four outlets.

## Medium — moisture shrink is elevator-only; other outlets gate but do not dock (OPEN)

**Evidence (source-verified):** `engine/elevator.ts` applies shrink and moisture-spread dockage to price. `tools/registry/market-channels.ts` calls `assertLotSaleable` as a severe-moisture *gate*, but a fresh grep of `engine/market-sale-paths.ts#settledLotPriceCents` for `moisture|shrink|dock` returned no matches. No moisture dockage appears in `direct-channels.ts`, `flower-quality.ts`, or `value-added-processing.ts`.

**Impact:** a wet lot just below the severe threshold pays a dry-lot price outside the elevator — the cross-outlet premium the persona seeks.

**Fix:** add a state-derived `moistureDockPerUnitCents` input to `market-sale-paths.ts#settledLotPriceCents`, computed by one shared helper alongside `elevator.ts#moistureShrinkPct`, and call it from all spot/direct/specialty settlement sites. Keep florist/processing paths gated by lot unit but apply the same dock to any moisture-bearing lot.

## Design — redirect route is advisory and silent with no lots (OPEN)

**Evidence (source-verified):** `tools/registry/market-sale-redirect.ts#cropSaleRedirectFor` returns `OK` with `sell_spot`/`sell_direct` when there are no lots or no named lot unit. This matches `lat.md/marketing-channels.md#Unit-aware crop sale routing`, so it is by design, but an agent may read `OK` as acceptance.

**Fix:** include explicit `advisoryOnly:true` and `requiresLotCheck:true` fields in the redirect payload and document them in the tool description.

## Verified guards (not findings)

- One canonical grade table, aliased not duplicated (`grade-discounts.ts:21,82`; `market-sale-paths.ts`).
- Payable price = `min(booked value, graded market quote)`; zero quote pays zero (`market-sale-paths.ts`).
- Bushel-only gate reused across spot, elevator, drying, quotes and direct channels.
- Direct channels reject unaccepted grades (`market-channels.ts`).

## Now-fixed items

None. All three findings remain open against the current tree.
