# Stage 4 — Sale

The sale path is the strongest part of this lens: a winning bid is resolved, commission, shrink and yardage are applied, a balanced cash/livestock_sales ledger entry is posted, the herd is reduced, and the result echoes the applied fees. Transport welfare reaches cash only as a folded payout multiplier; its itemised shrink and mortality fields are not separately auditable at settlement.

## What works

- Winner and reserve resolution are real (`src/farmbench/engine/livestock-processing.ts#auctionSale:124-209`): with bids present and top bid ≥ reserve, `grossCents = winning × head`, `commissionCents = round(gross × bps / 10000)`, `shrinkCents = round(gross × shrinkPct / 100)`, `yardageCents = yardagePerHead × head`, `netCents = round((gross − commission − shrink − yardage) × transport)` (`:188-194`), with a safe-integer guard (`:195-197`). [[lat.md/livestock#Dairy and processing]]
- The live tool supplies every deduction: `commissionBps: feeSchedule.commissionBps` (200 base, or 175 repeat-seller / 250 premium) from `auctionFeeSchedule` (`registry-livestock-depth.ts:301-308`, `livestock-processing.ts:76-96`), `yardageCentsPerHead: feeSchedule.yardageCentsPerHead` (150), and `shrinkPct: AUCTION_SHRINK_PCT` (2.5) at `registry-livestock-depth.ts:51,337-340`.
- Cash is genuinely mutated and reconciled: `postLedgerEntry(state.ledger, state.clock, 'Auction …', [{cash,debit,netCents},{livestock_sales,credit,netCents}])`, then `finance.cashCents = accountBalanceCents(ledger,'cash')` (`registry-livestock-depth.ts:373-393`; `src/farmbench/engine/ledger.ts:127,184`). **Probe:** gross 526¢ → commission 11¢, shrink 13¢, yardage 150¢, net 341¢ (transport multiplier 0.97 from `transportWelfare`), cash +307¢ in the forced arm.
- Herd and traceability mutate: the animal is removed or the remaining head/value reduced, and a `kind:'sale'` movement with `counterpartyId: result.buyerId` is appended (`registry-livestock-depth.ts:349-372`; `livestock-movements.ts#appendHerdMovement`). Partial sales keep a proportional book value (`:354-362`).
- The result is auditable: `data` carries `sold`, `winningBidCentsPerHead`, `buyerId`, `grossCents`, `commissionCents`, `shrinkCents`, `netCents`, `feeSchedule`, `appliedFees` and `ignoredArgs` (`registry-livestock-depth.ts:386-411`); `AUCTION_SHRINK_PCT` etc. are real constants, not cosmetic text.

## What is broken or missing for an AI agent

- **Transport welfare is folded, not itemised (F-05).** `transportWelfare` computes `transportScore`, `shrinkPct`, `mortalityPct`, `mortalityHead` and a `payoutMultiplier` that already embeds shrink and a mortality haircut (`src/farmbench/engine/livestock-welfare.ts#transportWelfare:254-295`, multiplier at `:286-292`). The auction tool consumes only `transport.payoutMultiplier` and echoes `transportScore` (`registry-livestock-depth.ts:278-283,340,400`); the fixed `AUCTION_SHRINK_PCT` is applied as the explicit shrink and `transport.shrinkPct`/`transport.mortalityHead` are never posted or deducted as head loss. A `poor`, long journey cannot kill an animal at auction even though the welfare helper reports mortality.
- **No welfare finding or notice at settlement.** `transportWelfare` returns an `issues` list and `violation` flag (`livestock-welfare.ts:266-271,246`) which the auction handler drops; the agent sees only a numeric `transportScore`, so a welfare breach has no observable consequence. [[lat.md/livestock-systems#Welfare and husbandry]]
- **No graded-lot/quality channel.** The sale is priced per head from catalog weight × dressing; there is no carcass grade, weight-class band or buyer premium applied to the auction quote, unlike the crop grade-table settlement described in [[lat.md/marketing-channels#Elevator and freight]]. This is a scope boundary rather than a bug, but it means "grade outcomes" named in section 4 do not surface on this path.

## How to fix

1. Pass `shrinkPct` as a bounded combination of `AUCTION_SHRINK_PCT` and `transport.shrinkPct` (or pass transport shrink explicitly and stop double-counting it in `payoutMultiplier`), and deduct `transport.mortalityHead` from `headCount` before computing gross so welfare-driven death loss is real.
2. Echo `transport.shrinkPct`, `mortalityPct`, `mortalityHead`, `issues` and `violation` in `result.data` and emit a notice when `violation` is true, giving the agent an auditable welfare-to-cash reconciliation.
3. Add a seeded integration test with `transport:'poor'`, `transportHours:30` asserting lower `netCents` than `standard` and a reduced live head count, not merely a different multiplier.

## Evidence

Source-verified: `src/farmbench/engine/livestock-processing.ts:76-96,124-209`; `src/farmbench/tools/livestock/registry-livestock-depth.ts:51,278-283,301-341,349-411`; `src/farmbench/engine/livestock-welfare.ts:236-295`; `src/farmbench/engine/ledger.ts:127,184`. Seed-1 probe (real, reserve-met arm): `grossCents:526, commissionCents:11, shrinkCents:13, netCents:341, transportScore:75, feeSchedule:{commissionBps:200,yardageCentsPerHead:150}, appliedFees:{commissionCents:11,shrinkCents:13,yardageCents:150}`. [[lat.md/events-markets#Markets and prices]]
