# Stage 10 — Resale, auction and NAV value — Row-crop tractor (300 hp) (`row_crop_tractor_300`)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: condition-only and realistic resale | `engine/machinery.ts#resaleValueAtCondition:400, #realisticResaleValueCents:477` |
| source-verified: auction gross/noise/fees | `engine/machinery.ts#auctionRealisedGrossCents:1560, #auctionSettlement:1711` |
| source-verified: auction tools | `tools/registry/machinery-auction.ts#list_machine_auction:28, #settle_machine_auction:114, #relist_machine_auction:369` |
| source-verified: lien gate | `engine/lender.ts#lienSaleGuard` |

## Full implementation trace

**Public tool/action.** `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`.

**Schema/registration.** One entry per tool; closed schemas admit reserve aliases and `dry_run`; no caller price field reaches the quote.

**Availability.** Leased machines are refused by `machine.leased === true` gates; lien release is required via `lienSaleGuard` with `SALE_REQUIRES_LIEN_RELEASE`.

**Engine mutation.** `auctionRealisedGrossCents` = book × condition × hours × age × market-day noise (registered RNG stream); `auctionSettlement` nets 3% commission + 15,000¢ transport; failed reserve posts 7,500¢ once and relisting adds nothing; `sellMachine` removes the asset and credits proceeds once.

**NAV.** `scoreFarmRun` reads the persisted resale basis; NAV debits the true cost once and no buyer label can alter it.

**Observation.** Realised hammer, commission, transport and net are returned in tool data; `NEEDS_RELIST` maps to `relist_machine_auction`.

## Conclusion

Sale/auction prices are state-derived, caller-proof and NAV-consistent. Fully functional.

Evidence class: source-verified (current `src/`). No dispatcher probe, no `bun test`, no live provider. Runtime success is not claimed.
