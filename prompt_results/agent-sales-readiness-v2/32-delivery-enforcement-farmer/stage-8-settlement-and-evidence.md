# Stage 8 — Settlement and evidence

Design intent: a fixed-seed year must show value landing in cash/receivables/NAV and the seam must change outcomes.

**Status: cash effects are real, but the default gate makes them optional. (source-verified)**

When `sell_spot` settles, cash rises by engine-derived revenue minus drying, friction and queue idle cost (`markets-tool-sell-spot.ts:613-675,789-805`), backed by inventory consumption in `sellSpotLot` (`engine/markets.ts:870-910`). When enforcement is on and a haul is required, cash is gated behind a real booking/work order (`:286-331`; `logistics.ts:960-1055`) and optionally a `settle_elevator` ticket (`logistics.ts:1764-1907`). Buyer standing and notices are real state changes in both modes.

The seam is not cosmetic — it changes *when* cash may post — but the default configuration selects the direct mode contrary to `deliveryEnforcementEnabled`, so a plain `--seed 1` season will not encounter the delivery gate unless the agent passes `enforceDelivery:true`.

**Finding (high, source-verified):** the delivery-required contract is not the default behaviour. Fix: unify the two gates (stage 2) and add paired reference evidence (stage 7).

**Probe note:** no dispatcher run was executed; no runtime cash/standing delta is claimed. Evidence is source-verified or committed-artifact.

Live chain: `sell_spot` (`:613`) → `sellSpotLot` (`markets.ts:794`) → ledger (`:905`); enforced path (`:286-331`) → `scheduleHaulBooking` (`logistics.ts:598`) → `settle_elevator` (`:1292`).
