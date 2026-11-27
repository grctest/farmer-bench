# Stage 7: Blacklist

**Auditor question.** Check buyerChannelGate; is a blacklisted buyer actually removed from the dispatcher sale tool?

## Design claim

The named helper should remove a buyer from sale access.

## Source-verified evidence

**Scope mismatch:** `engine/apiary-quality.ts#buyerChannelGate` (`:867`) is the honey buyer-band capacity gate; its only live caller is `tools/livestock/registry-livestock-sales.ts:877` for `honey_extracted`. General blacklist removal is implemented by `engine/buyer-standing.ts#buyerStandingBlock` (`:129-136`), called by `tools/registry/markets.ts:132,1065`, `tools/registry/market-channels.ts:359`, `tools/registry/markets-tool-sell-spot.ts:157,270`, `engine/market-system.ts#lotSaleBlock:1140` and `marketing-contracts.ts:1019`. `getBuyerStanding.blacklisted` (`:118-122`) combines the score band with the persisted marker.

## Runtime / artifact evidence

Source-verified across six call sites; no blacklist sale rejection was dispatcher-observed.

## Verdict

**WORKS for the mechanic; the prompt's cited helper is not the blacklist authority — recorded as a stale/scope finding.**

## Fix

Cite `buyerStandingBlock` as the blacklist gate; keep `buyerChannelGate` scoped to honey bands.

