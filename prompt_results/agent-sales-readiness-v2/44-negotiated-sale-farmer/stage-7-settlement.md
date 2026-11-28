# Stage 7 — Settlement

**Works (source-verified + runtime-probed).** `settle_negotiated_sale` (`src/farmbench/tools/registry/advanced-systems.ts:529-668`) is in the seed-1 dispatcher tool list. After session/lot/quantity checks (`:543-594`), the band guard (`:595-610`) and standing check (`:612-624`), it calls `sellSpotLot` with `agreedPriceCents` (`:625-635`), records buyer sale (`:637-640`), marks the session `settled` (`:642-654`) and returns `priceCents`, `ignoredPriceCents` and `revenueCents` (`:656-665`). So cash/receivable and reputation genuinely move at the engine price.

**runtime-probed**: seed-1 `get_negotiation_status` returned `OK` with `sessions:[]` and fee bands; `open_negotiation` with an unknown profile returned `UNKNOWN_PROFILE`, showing profile validation. A full multi-round settlement needs an accepted session, which no committed scenario creates (stage 8), so the cash delta is **source-verified** rather than observed.

**Broken / missing (finding F-02, LOW).** `settle_negotiated_sale` has no entry in `src/farmbench/tools/input-schema-fallbacks.json`; `schemaWithExtraArgs('settle_negotiated_sale', 'negotiation', {priceCents})` (`:538-540`) falls back to common arg keys, so a scripted provider may omit `sessionId`, `lotId` or `quantity`.

**Fix.** Add a per-tool fallback array with `sessionId`, `lotId`, `quantity`, `priceCents`.

Grounding: `lat.md/finance.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-catalog.md`.
