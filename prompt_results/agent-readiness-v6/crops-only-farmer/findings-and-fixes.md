# Findings and fixes - crops-only farmer

Prior-audit notes are historical leads; each item was re-checked in current source this session.

## CRO-01 - No fixed-seed crops-only margin (High)

- **Evidence class:** committed-artifact (absence), historical lead confirmed.
- **Where:** no crops-only committed margin; `docs/reference/scripted-year-baseline.json` is a mixed driver and unprofitable on seeds 1-3. A `crops-only` driver exists in `LIFECYCLE_DRIVERS` per lat.md runner-scripts, but no committed paired economic evidence was found for this persona.
- **Fix:** publish a crops-only reference attempt with a `provisional-interim` band and paired careful/control evidence.
- **Positive regression:** 365-day crops-only attempt reaches terminal state, invariants hold, band reported.
- **Negative regression:** no-op golden hash unchanged; a non-finite opening NAV raises in `driverWithinBand`.

## CRO-02 - `sell_spot` preflight and settlement can resolve different lots (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts:287-300` preflight picks `state.inventory.find(productId === crop)` (no delivery filter); settlement at `:402-420` picks the delivery-preferred lot (`storageStructureId === 'elevator' || === deliveryDest`).
- **Why:** the safety preflight can reject because an unrelated first lot is held, or pass because it is clean, while the settled lot is a different one. Settlement re-runs `lotConsumptionBlock` on its own lot, so this is friction/misleading feedback rather than a gate bypass.
- **Fix:** resolve the target lot once (the settlement predicate) before preflight and reuse that id for both.
- **Positive regression:** two same-crop lots, one held and one at the elevator; a sale with no `lotId` settles the elevator lot and is not rejected by the held lot.
- **Negative regression:** a named held `lotId` is still refused with its hold code; a named unknown lot returns `UNKNOWN_LOT`.

## CRO-03 - Unit redirect can describe a different lot than intended (Low)

- **Evidence class:** source-verified (`market-sale-redirect.ts#cropSaleRedirectFor` described in lat.md marketing-channels).
- **Where:** `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor`.
- **Why:** a mixed bushel/pound crop without a lot id is redirected by `lots[0].unit`, so the suggested channel may not accept the lot the caller meant. The redirect is advisory and executes no sale.
- **Fix:** when multiple units exist, return both eligible channel sets keyed by unit instead of one.
- **Positive regression:** a crop with a `bu` lot and an `lb` lot returns `sell_spot/settle_elevator` and `sell_spot/sell_direct` respectively.
- **Negative regression:** a single-unit crop keeps today's exact redirect.

## Not confirmed / not re-reported

- `PERSONA_CRITICAL_OPPORTUNITY_IDS` is live: `src/farmbench/engine/observe.ts:134` declares the set and `:731-777` reserves a slot and marks `personaCritical`.
- Zone truth: `attachRealismZonesToField` exists at `src/farmbench/engine/scenario.ts:414` and is applied at `:740`.
- No duplicate registration of the field-work tools was found.
