# Gate 8 - Valued and refused correctly

**Verdict: PARTIAL.** Money valuation and sale refusals are engine-derived and ignore caller price labels. But the *capability* attached to a loader can outlive or exceed the owned attachment through a self-attachment stamp, an attachment-bound-as-power-unit, or a sold attachment whose configure stamp survives - a caller-side capability upgrade even though the price is not upgraded.

## Gate record

| Record | Value |
|---|---|
| Public tool/action and schema | `sell_machine` (45), `list_machine_auction` (45.5), `settle_machine_auction` (45.6), `relist_machine_auction` (45.7), `pledge_collateral`, `release_lien`, `pay_off_lien`, `repair_machine`, `configure_machine` |
| Registration/availability predicate | Phase gates; sale refuses leased, bound/in-use and liened machines; pledge resolves the asset from state |
| Handler | `machineryToolEntries`; `auctionToolEntries`; `financeCreditToolEntries` |
| Engine mutation | Removes the machine on sale; writes auction listing status; writes pledge funds and lien markers |
| Scheduler/Night caller | None for sale; the sale consumes scheduler binding state (`boundMachineIds`) |
| Persisted state | `machinery.machines[]`, `machineAuctions[]`, `programsState.applications/funds`, ledger |
| Observation/alert | `get_machinery_status` resale/quote rows; auction listing rows; pledge notice |
| Recovery action | `release_lien`/`pay_off_lien` before sale; `cancel_work_order` before sale; relist after a failed reserve |
| Buyer/disposal gate | `LEASED_MACHINE`, `MACHINE_IN_USE`, `SALE_REQUIRES_LIEN_RELEASE`, `AUCTION_CLOSED`, `NEEDS_RELIST`, reserve failure |
| Ledger/NAV settlement | Cash debit, equipment credit, `other_income` gain or `equipment_disposal_loss` debit; NAV drops the machine's recorded resale and gains the cash |
| Exact source symbol(s) | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents`, `#auctionRealisedGrossCents`, `#auctionMeetsReserve`, `#auctionSettlement`, `#resaleValueAtCondition`; `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` lines 619-630, 1460-1605; `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries`; `src/farmbench/engine/lender.ts#lienSaleGuard`; `src/farmbench/tools/registry/finance-credit.ts` lines 781-890 |
| Evidence class | source-verified |

## Correct refusals and valuations

- Direct sale and auction ignore `priceCents`, `price_cents`, `price`, `rateBps`, `rate_bps`, `rate`, `newPriceCents`, `usedPriceCents`, `relistFeeCents`, `repairQuoteCents` and echo them as `ignoredArgs`.
- Direct sale gross is `machineSaleQuoteCents` = `realisticResaleValueCents(machine, condition, clock)`: condition once, hours/age depreciation, 0.25 used-sale haircut, zero for leased.
- Auction hammer is `auctionRealisedGrossCents` = full-condition basis x condition x hours factor (`1/(1 + hours/4000)`) x age factor (floor 0.4) x +/-10% seeded noise; the reserve gates the gross; commission 3% and 15,000c transport are applied afterwards.
- Leased machines are refused by sale, auction and relist; bound machines are refused; a liened machine is refused with `SALE_REQUIRES_LIEN_RELEASE` and an enabling tool.
- `pledge_collateral` resolves the machine's value from state (`resolveCollateralValueCents`) and echoes any caller `collateralValueCents` as ignored. A pledged machine cannot then be sold without a release.

## Capability laundering paths (the gate failure)

1. **Self-attachment.** `configure_machine` on the loader with `attachmentId` equal to the loader's own machine id accepts it: `resolveFleetBinding` finds the loader, the catalog row exists, and no check requires `attachmentMachine.machineId !== machine.machineId`. The stamped `attachmentId: skid_loader` then resolves `ratedLoadT: 1.5` (instead of the bucket's 0.8) and marks every sub-task suitable.
2. **Attachment as power unit.** The bucket/blade/forks are `kind: loader` with `capabilities: [construct]` and (after acquisition) their own tank. Binding a construct order directly to the bucket is accepted by `machineCapabilityVerdict`, so the 3,000,000c loader is optional.
3. **Sold attachment still configured.** `sell_machine`/auction removes the attachment record but never clears `attachmentId`/`configure.attachmentId` on the loader. Dispatch resolves the catalog row by id and skips the attachment-machine checks when the fleet record is missing, so the loader keeps the sold implement's capability and rating.

None of these raises the *cash* quote for a machine - price truth is sound - but each lets an agent operate a capability it does not own, which is the "no caller upgrade" requirement.

## Positive/negative scenarios

- Positive: list the damaged loader at auction with reserve above the hammer; settlement records `not_sold`, posts the 7,500c failed-sale fee once, and relisting posts no second fee.
- Negative: `sell_machine` on a leased loader returns `LEASED_MACHINE`; on a pledged loader returns `SALE_REQUIRES_LIEN_RELEASE`.
- Negative (bypass): configure the loader as its own attachment, sell the bucket machine, and the loader still passes the construct capability gate with the bucket's catalog row.
