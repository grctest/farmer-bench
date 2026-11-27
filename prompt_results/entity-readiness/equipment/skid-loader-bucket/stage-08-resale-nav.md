# Stage 8 — Resale and NAV (`skid_loader_bucket`)

**Stage verdict: Functional (source-verified; no runtime probe).**

## Full trace

| Gate | Evidence |
|---|---|
| Tools | `sell_machine` (order 45), `list_machine_auction` / `settle_machine_auction` / `relist_machine_auction` (`registry/machinery-auction.ts`), `release_lien` / `pay_off_lien` (`registry/finance-credit.ts`). |
| Schema | Generated closed schemas with `machineId`; price/reserve overrides are echoed as ignored (see `IGNORED_SALE_PRICE_ARGS`, `REJECTED_PRICE_ARG_KEYS`). |
| Handler | `sell_machine` refuses leased kit, checks `lienSaleGuard`, refuses in-use machines, computes `machineSaleQuoteCents`, nets `auctionSettlement` (3% commission, 15,000¢ transport) and posts balanced entries (`registry/machinery.ts:1499-1623`). |
| Engine | `resaleValueAtCondition` scales from stable `fullConditionValueCents` (`machinery.ts:400-412`); `realisticResaleValueCents` adds hours/age depreciation and 0.25 haircut (`:477-492`); `auctionRealisedGrossCents` uses seeded `machinery.auction` stream (`:1560-1616`). |
| Scheduler/Night | Auction settlement is synchronous tool-driven; no Night caller required for private sale. |
| Persisted state/invariants | `sellMachine` removes exactly one machine id (`equipment-acquisition.ts:83-104`); ledger cash recomputed from postings; invariants assert uniqueness/money bounds. |
| Observation/alert | Lien refusal returns `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: release_lien`; sale result reports gross, commission, transport, book, gain/loss. |
| Ledger/NAV | Debit cash, credit equipment, gain/loss balancing entries (`registry/machinery.ts:1552-1599`); NAV sums each machine's `resaleValueCents` separately (`scoring.ts:549-550`). |
| Exact symbols | `machinery.ts#machineSaleQuoteCents`, `#auctionSettlement`, `#resaleValueAtCondition`; `lender.ts#lienSaleGuard` (`:661-669`); `equipment-acquisition.ts#sellMachine`. |

## Evidence matrix

| Claim | Evidence class | Result |
|---|---|---|
| Resale/auction/commission/transport/lien settle the bucket once | source-verified | Single id removal plus single balanced posting; `lienSaleGuard` blocks a pledged id; auction tools apply the same guard (`machinery-auction.ts:164,419`). |
| Contributes to NAV as a separate machine | source-verified | `computeNav` reduces over `state.machinery.machines`, so the bucket's `resaleValueCents` is its own bucket; leased kit carries zero. |
| Caller price cannot override | source-verified | Sale handler never reads a price key; price aliases are in the ignored/rejected sets. |

**Findings:** none at this stage. **Regressions:** positive — selling an unencumbered bucket credits cash by engine quote less commission/transport and removes one machine; negative — a pledged bucket returns `SALE_REQUIRES_LIEN_RELEASE` and leaves cash and the machine unchanged.
