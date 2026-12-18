# Gate 8 - Valued and refused correctly

**Verdict: Partially functional.**

The catalog declares no guardian-dog products, and product, donation and collateral outlets
refuse. But the processing outlet accepts a guardian dog and schedules a `guardian_dog` product
payout, and the live sale/cull outlets accept the dog at 0 c/head. Those are real exits that the
"no saleable output" contract does not describe.

## Trace tuple

- **Tool/schema**: `sell_product`, `process_livestock`, `send_to_processing`,
  `manage_livestock action=sell|auction`, `cull_livestock`, `donate`, `pledge_collateral`.
- **Availability**: livestock domain active (`availableToolsForState`); `donate` and
  `pledge_collateral` phase-gated by their own entries.
- **Handler**: `registry-livestock-sales.ts#sellLivestockProduct`;
  `registry/animal-care.ts#animalCareEntries` (`process_livestock`, `cull_livestock`);
  `registry-livestock-depth.ts#manageLivestockDepth` (`send_to_processing`, `auction`);
  `registry-livestock.ts#manageLivestock` (`sell`); `registry/community.ts` (`donate`);
  `registry/finance-credit.ts` (`pledge_collateral`).
- **Engine**: `livestock-sale-gate.ts#livestockSaleGate` and `#LIVESTOCK_SALE_GATE_CODES`;
  `animal-enterprises.ts#CULL_PRODUCT_BY_SPECIES`;
  `livestock-value.ts#removeHeadAndValue`, `#livestockSaleBookValueEntries`;
  `lender.ts#resolveCollateralValueCents`; `market-system.ts#settleDueProcessing`.
- **Scheduler/Night caller**: `settleDueProcessing` in the market Night pass.
- **Persisted state**: herd head/value, scheduled processing item, receivable, ledger.
- **Observation/alert**: `get_herd_status` processor pickup, `predationRecoveryPath.restock`
  (`freeRestock:false`).
- **Recovery action**: paid replacement only.
- **Buyer/disposal gate**: table below.
- **Ledger/NAV**: table below.
- **Evidence class**: source-verified.

## Outlet matrix

| Attempt | Result | Cash/NAV effect |
|---|---|---|
| `sell_product product=guardian_dog` | `UNKNOWN_ID` (no catalog product) | none |
| `process_livestock herdId=<dog>` | `UNKNOWN_PRODUCT` because `animal.products` is empty | none; head kept |
| `send_to_processing herdId=<dog>` | **Accepted**: gate passes, herd spliced at 0 head, scheduled `kind:'processing', productId:'guardian_dog', unit:'head'` with `amountCents > 0`; receivable posted | cash paid at due day through `settleDueProcessing`; book value removed against proceeds |
| `manage_livestock action=auction herdId=<dog>` | **Accepted**: bid ladder from `auctionBookValueCentsPerHead` (book value fallback), reserve 0.85, fees; herd spliced at 0 head | real auction proceeds |
| `manage_livestock action=sell herdId=<dog>` | **Accepted**: `defaultCullPriceCentsPerHead` returns 0 (no weight/price row for guardian_dog); `priceCentsPerHead=0` passes the `>=0` check; herd kept at head 0 | 0 cash in, 40,000 c book value written to `losses`; walk stamp retained |
| `cull_livestock herdId=<dog>` | **Accepted**: same 0 c/head default; herd spliced at 0 head | 0 cash, book value written off |
| `donate` dog | Refused: donation resolves an inventory lot; no `guardian_dog` lot exists | none |
| `pledge_collateral collateralId=<dog herd>` | Refused: `resolveCollateralValueCents` only resolves machines, structures and warehouse-receipted lots | none |
| Sell carcass / dog product lot | No such lot can be created (`process_livestock` refuses) | none |
| Insurance / ownership transfer / forced sale | No dog policy or transfer seam; forced exit is the live/auction sale above | - |

## Required proofs

- No dog saleable output exists: **catalog-true** (`products: []`) but **not enforced at every
  outlet** - `send_to_processing` schedules one.
- Any attempted dog sale or collateral use is refused: **not met** - product and collateral are
  refused, live sale/cull/auction/processing are accepted (three of them pay real money).
- Predation losses depress protected-livestock value through the same gates: **met** - losses
  remove head and book value and are reflected by the livestock NAV bucket and sale gates.

## Evidence

Source-verified: `registry-livestock-sales.ts#sellLivestockProduct` lines 517-536;
`registry/animal-care.ts#process_livestock` lines 1188-1209; `registry-livestock-depth.ts`
lines 269-503 (auction) and 562-903 (processing); `registry-livestock.ts#sellLivestock`
lines 2735-3002; `livestock-breeding.ts#defaultCullPriceCentsPerHead` lines 128-164;
`lender.ts#resolveCollateralValueCents` lines 705-741;
`market-system.ts#settleProcessingItems` lines 1136-1173.
