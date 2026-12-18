# Surface 2 - buyer switching

Design: `lat.md/compliance-trade.md#Food safety` - withdrawal and residue gates apply at every outlet, and shared refusals cannot be escaped by switching channel.

## Authorities

- Milk: `src/farmbench/engine/dairy-operations.ts#milkOutletBlock` derives grade, hold,
  quarantine and tank-temperature truth once for the processor and every alternate
  outlet; alternate payable is capped at 1.0 while the processor may reach 1.25, and a
  blocked lot pays zero. The sale handler checks
  `checkLivestockSaleAllowed` over every welfare herd before quoting
  (`registry-livestock-sales.ts:938-980`).
- Honey: `registry-apiary-harvest.ts#honeyTradeBlocked` is called by spot, neighbour and
  contract outlets (`markets.ts:986`, `market-channels.ts:964`, `community.ts:384`).
- Crop/lot residue: `food-safety.ts#lotConsumptionBlock` is reused by donation,
  neighbour sale, feed diversion, slaughter, salvage, insurance and collateral
  (`sharedOutletLotBlock`, line 980).
- Buyer identity does not enter any withdrawal predicate: the gates take herd/lot state
  and the clock only. Report/certification premiums resolve through
  `certifications.ts#resolveCertificationSale`, which is applied after the safety gate.

## Runtime probe (seed 1)

After treating H-001 (48-tick withdrawal), the herd's `matchingWithdrawalActive` is true
for a layer product and false only for a product of another species; the block decision
does not take a buyer argument at all.

## Verdict

Changing buyer or channel cannot reset the obligation: the clock lives on the herd or
lot, and every outlet re-reads it. This is structural, not an outlet-by-outlet checklist
that could miss one.
