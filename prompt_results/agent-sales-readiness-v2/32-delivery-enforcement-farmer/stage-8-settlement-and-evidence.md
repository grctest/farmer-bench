# Stage 8 — Settlement and evidence

**Status: cash effects are real, but the default gate makes them optional.**

When `sell_spot` settles, cash rises by the engine-derived revenue minus drying, friction and queue idle cost (`tools/registry/markets-tool-sell-spot.ts:613-675,789-805`), backed by inventory consumption in `sellSpotLot` (`engine/markets.ts:870-910`). When enforcement is on and a haul is required, cash is gated behind a real booking/work order (`sell_spot` `:286-331`; `haul_load` `logistics.ts:960-1055`) and optionally a `settle_elevator` ticket (`logistics.ts:1764-1907`). Buyer standing and notices are real state changes in both modes.

The seam is therefore not cosmetic — it changes *when* cash may post — but the default configuration selects the direct mode contrary to `deliveryEnforcementEnabled`, so an agent playing a plain `--seed 1` season will not encounter the delivery gate unless it passes `enforceDelivery:true` explicitly.

**Finding (high, source-verified):** the delivery-required contract is not the default behaviour. Fix: unify the two gates (stage 2) and add paired reference evidence (stage 7); then the default seed-1 run will genuinely require delivery.

**Probe note:** no fixed-seed dispatcher probe was completed; no runtime cash/standing delta is claimed. All statements above are source-verified or explicitly cited committed baseline data.

Live-caller chain: `sell_spot` (`:613`) → `sellSpotLot` (`markets.ts:794`) → ledger (`:905`); enforced path (`:286-331`) → `scheduleHaulBooking` (`logistics.ts:598`) → `settle_elevator` (`:1292`). Source-verified, not runtime-probed.
