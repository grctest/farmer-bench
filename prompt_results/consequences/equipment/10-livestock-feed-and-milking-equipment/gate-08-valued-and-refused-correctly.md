# Gate 8 - Valued and refused correctly

Milk grade/SCC/spoilage and machine resale/auction/collateral consume the same
persisted truth; no caller label or weaker outlet launders refused milk or
damaged assets.

## Verified (source-verified)

- `milkOutletBlock` (`dairy-operations.ts:911-991`) derives grade, SCC discount,
  dump share and payable multiplier once; `processor` maps to the shared
  `neighbour_sale` lot gate and every alternate outlet (`MILK_ALTERNATE_OUTLETS`)
  runs the same block. A caller tank-temperature override is echoed in
  `ignoredArgs`, not applied.
- A rejected (SCC), dumped or blocked lot pays zero with a disposal cost and an
  enabling tool.
- `milkSpoilageShare` reduces payable revenue on the sale path
  (`registry-livestock-sales.ts:1296-1300`).
- Machine resale uses `withRecomputedResale`; auction uses
  `auctionSettlement`; lien sales are guarded.

## Gaps

- Two capacity authorities (`BULK_TANK_CAPACITY_L` reported vs
  `machine.milkCapacityL` enforced) can disagree if either changes (F1).

## Verdict

Refusal is shared across outlets and caller-proof. Capacity authority is split.
