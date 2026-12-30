# Stage 5 — Sale call

Call `sell_machine` and `sellMachine` through the dispatcher; confirm the engine-derived quote is authoritative and a caller-supplied price is rejected.

## Code path

- `sell_machine` is registered at `src/farmbench/tools/registry/machinery.ts:1503`
  (domain `machinery`, phase `M/A/E`), and exposed in
  `src/farmbench/tools/input-schema-fallbacks.json` (`tools.sell_machine`,
  arguments include `machineId`/`machine_id`, no price key).
- Handler: resolve machine → reject leased / lien / `MACHINE_IN_USE` /
  dirty sprayer → `grossCents = machineSaleQuoteCents(machine, state.clock)` →
  `settlement = auctionSettlement(grossCents)` (3% commission
  `AUCTION_COMMISSION_RATE` at `machinery.ts:1895`, flat
  `AUCTION_TRANSPORT_CENTS = 15,000` at `:1898`) → post balanced ledger →
  `sellMachine(posted, machineId, proceeds, { cashAlreadyPosted: true })`
  (`equipment-acquisition.ts:132`) → `closeMachineAuctionListings`.
- Caller price labels are stripped into `ignoredArgs` via
  `IGNORED_SELL_MACHINE_PRICE_KEYS` (`registry/machinery.ts:626-641`).

## Probe (`--seed 1`, fixed)

Calling `sell_machine` on `combine_class7` with a forged
`priceCents: 999_999_999`:

- `code: "OK"`, `grossCents: 825,000`, `commissionCents: 24,750`,
  `transportCents: 15,000`, `proceedsCents: 785,250` — equals
  `machineSaleQuoteCents(machine)` and ignores the forged value.
- `ignoredArgs: ["priceCents"]`.
- Machine removed (`machineCount` 10 → 9); attachment/header detach executed by
  `detachSoldMachine`.

## Other sale paths that share the quote

- `cancel_machine_order` on a delivered machine delegates to `sell_machine`
  (`registry/machinery.ts:1384-1394`).
- Auction paths price through `auctionRealisedGrossCents` /
  `auctionSettlement` (`machinery.ts:2218`) and the same stable basis.

## Verdict

**Pass.** The dispatcher reaches the engine quote, ignores caller price labels,
and `sellMachine` mutates ownership for real. Evidence: `runtime-probed`
(seed 1) + `source-verified`.

