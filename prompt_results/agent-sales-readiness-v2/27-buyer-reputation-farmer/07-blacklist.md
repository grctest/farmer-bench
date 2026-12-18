# Stage 7 - Blacklist: is a blacklisted buyer actually removed from the sale surface?

**Intent (docs).** `lat.md/compliance-trade.md#Finance, certification and program authority` and
`lat.md/community-welfare.md#Counterparty reputation`: a suspended counterparty should be refused
structurally, with an appeal path. `lat.md/scoring.md#Settlement trust boundaries`: "a blacklisted
buyer is refused structurally by `buyerStandingBlock` with code `BUYER_SUSPENDED` and enabling tool
`appeal_contract_default`, before any price is quoted."

## How the block resolves

`src/farmbench/engine/buyer-standing.ts#getBuyerStanding` (153-214) computes a buyer's score from
the reputation graph averaged with any delivery standing, then:

- `blacklistedBuyers` list membership (with aliases) -> `blacklistCause: 'list'`;
- otherwise `reputationBand(score) === 'blacklisted'` (score < 15) -> `blacklistCause: 'band'`.

`#buyerStandingBlock` (222-235) returns `{ code: 'BUYER_SUSPENDED', enablingTool }`, where the
enabling tool is `appeal_contract_default` for a listed buyer and `get_market_standing` for a band
blacklist.

Live block call sites (source-verified): `sell_spot` (`markets-tool-sell-spot.ts` lines 203-217 and
321-337), `settle_elevator` (`logistics.ts` 1559-1572), `sell_direct` (`market-channels.ts` 490-501),
the finished-goods outlet (`markets.ts` 176-177), `send_to_processing` (1429-1436), forward
settlement (`marketing-contracts.ts` 1118-1135), contract signing (`marketing-contracts.ts`
486-498), `deliver_to_coop` (`community.ts` 577-588), Night limit fills (`market-system.ts`
1572-1582) and negotiation (`advanced-systems.ts` 767). The alias map
(`buyer-standing.ts` 46-56) makes `elevator-staff` and `spot_elevator` block with `elevator`.

## Fixed-seed probes (`seed 1`)

Sale block, elevator score 0 (band blacklist, no persisted list):

```
sell_spot:          BUYER_SUSPENDED, enablingTool: get_market_standing
appeal_contract_default: VALIDATION_ERROR "buyer is not blacklisted"
get_market_standing: blacklistedBuyers: []
```

Destination ranking with elevator score 0 (`get_elevator_matrix {lotId}`):

```
matrixCode: OK
destinations: ['coop_contract', 'spot_elevator']   <- spot_elevator is blacklisted
```

So the block is real, but the surrounding loop is inconsistent.

## Gaps

1. **Band blacklist is a permanent lockout (F2).** The appeal tool requires the buyer to be on the
   persisted list (`market-channels.ts` lines 286-295). For the `elevator` key the only positive
   reputation writer is a sale through that buyer (`recordSaleReputation`), and every such sale is
   blocked while blacklisted (no other writer - processor, supplier, consultation, neighbour - touches
   `elevator`). The buyer can never recover.
2. **The appeal path is asymmetric.** Listed blacklists can be appealed (evidence must be
   corroborated by `appealEvidenceSatisfied`, `marketing-contracts.ts` 174-189); band blacklists
   cannot. The appeal's seeded `reviewDraw` is computed but unused - `const granted = true`
   (`market-channels.ts` line 333).
3. **The destination board advertises blacklisted buyers (F6).**
   `src/farmbench/tools/registry/logistics.ts#rankHaulDestinations` (432-526) filters by crop,
   certification, capacity and queue but never by `buyerStandingBlock`; `get_elevator_matrix`
   (789-930) ranks them (the probe ranked the suspended `spot_elevator` second) and can name one as
   `dest`. `sell_spot` then refuses the destination it was told to use.
4. **The alert only covers the list.** `src/farmbench/engine/observe-alerts.ts` 3253-3267 loops
   `blacklistedBuyers`; a band blacklist raises nothing.
5. **Contract signing checks the raw id only.**
   `src/farmbench/engine/marketing-contracts.ts#signForwardContract` (486-498) compares
   `input.buyer.trim()` with the persisted list - not the alias key and not the band. A
   band-blacklisted buyer can sign a contract that can never settle.
6. **The enabling tool cannot answer the question.** `get_market_standing`
   (`market-channels.ts` 442-461) does not return score or band and takes no buyer filter
   (Stage 1).

## What works

The block itself is structural and precedes pricing in every main outlet; the alias fold covers
`spot_elevator` and `elevator-staff`; the persisted-list appeal clears the list entry, restores
30 reputation points and clears the buyer-default markers
(`market-channels.ts` 360-420 -> `restoreDefaultReputation`). This was probed: from the
deferred-pay run's end state, `appeal_contract_default {buyer:'spot_elevator'}` returned `OK`,
`granted: true`, `blacklistedBuyers: []`, standing 20 -> 30, `reviewDraw: 0.7071` (unused).

## Fixes

- Add a band-blacklist recovery: let the appeal accept `blacklistCause: 'band'`, or add a
  score-recovery path that does not require a blocked sale (e.g. a paid good-faith deposit or a
  successful sale at a different channel of the same buyer org).
- Filter (or annotate `blocked`) blacklisted buyers in `rankHaulDestinations`/`get_elevator_matrix`.
- Emit the blacklist alert from `blacklistCause !== null`, not from the list array.
- Use `standingKeyForBuyer` in `signForwardContract` and in the alert's buyer identity.
- Either use the appeal `reviewDraw` or delete it.
