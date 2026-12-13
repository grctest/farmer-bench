# Path: standing persistence and re-sign

Scope: whether a default mark survives a re-sign attempt and a phase boundary.
Docs: `lat.md/marketing-channels.md#Forward contracts and collections`.

## Marker reads

`buyerDefaultKey` (`src/farmbench/engine/marketing-contracts.ts:151-153`) is
read by:

- `appealEvidenceSatisfied` (`:183`),
- `clearBuyerDefaultMarkers` (`:310-321`),
- deferred-pay settlement (`:856`),
- the observation view (`src/farmbench/engine/observe-views.ts:1461-1467`).

It lives in `programsState.applications`, which is persisted state and would
survive a phase boundary and a re-sign.

## Re-sign path

`signForwardContract` refuses only buyers in `marketSalePaths.blacklistedBuyers`
with `BUYER_BLACKLISTED`, pointing at `appeal_contract_default`
(`marketing-contracts.ts:486-491`). That blacklist is written only inside the
buyer-default branch (`:960-964`), which needs the marker.

## Seller shortfall instead

Walking away from delivery triggers the shortfall path
(`marketing-contracts.ts:1303-1448`): a buyback payable paid from cash, a
`contract_buyback_lien` scheduled item, a `CONTRACT_DEFAULT` notice, a
counterparty-standing dock from `forwardDefaultOutcome`
(`:1373-1407`) and `recordDefaultReputation` (`:1403-1407`). The lat doc is
explicit that a seller shortfall "do[es] not blacklist the buyer or set a
buyer-default marker".

## Assessment

The persistence machinery is sound (a marker in `applications` would survive),
but no workflow writes it, so objective 5 cannot be exercised: there is no
buyer-default mark to survive, and re-signing with the same buyer is allowed
after a seller shortfall. The seller-standing consequence does persist and
reprices future shortfall terms through `termsMultiplier`
(`:1316-1322`). This is `findings-and-fixes.md` F1/F4.

Runtime behaviour not re-probed.
