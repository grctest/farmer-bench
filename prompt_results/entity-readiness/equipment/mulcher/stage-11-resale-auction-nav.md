# Stage 11 — Resale, auction and NAV

The persona may keep, privately sell or auction the mulcher; all outlets must use
the same persisted condition/hours truth and post cash once, with NAV counting
either the asset or the proceeds. This stage is functionally complete.

## Evidence matrix

| Claim | Source symbol / location | Class | Gate |
|---|---|---|---|
| `resaleValueAtCondition` prices from full-condition basis × condition | `machinery.ts#resaleValueAtCondition` (266-278), `#fullConditionValueCents` (256-263) | source-verified | Effective |
| Hours/age depreciation and 0.75 resale haircut in the live quote | `machinery.ts#realisticResaleValueCents` (305-315), `#machineSaleQuoteCents` (1151-1153), `USED_MACHINE_SALE_HAIRCUT_PCT` (1143) | source-verified | Effective |
| Auction gross: condition × hours × age × ±10% noise on `machinery.auction` stream | `machinery.ts#auctionRealisedGrossCents` (1195-1248), `#machineAgeYears` (1130-1136) | source-verified | Effective |
| 4%/year depreciation, 0.4 floor | `AUCTION_AGE_DEPRECIATION_PER_YEAR` (1121), `AUCTION_MIN_AGE_FACTOR` (1123) | source-verified | Effective |
| 3% commission + 15,000¢ transport | `machinery.ts#auctionSettlement` (1300-1319), `AUCTION_COMMISSION_RATE` (1107), `AUCTION_TRANSPORT_CENTS` (1109) | source-verified | Settled |
| 7,500¢ relist fee | `AUCTION_RELIST_COST_CENTS` (1115); `auction.ts#relist_machine_auction` (321-420) | source-verified | Settled |
| Private sale, auction use same gross and balanced postings | `machinery.ts#sell_machine` (517-630); `auction.ts#settle_machine_auction` (121-...) | source-verified | Effective / Settled |
| `scoreFarmRun` counts `machine.resaleValueCents` only while owned | `scoring.ts:461-462,549,658` (0.75 forced-liquidation haircut) | source-verified | Settled |
| Helper naming drift: gross helper excludes fees; condition helper excludes hours | `machinery.ts#auctionRealisedGrossCents`, `#resaleValueAtCondition` vs `#auctionSettlement`, `#realisticResaleValueCents` | source-verified | Low — **MUL-012** |

## Full trace

- **Public tool/action + exact schema.** `sell_machine` (`action: sell`, phase
  `M/A/E`), `list_machine_auction`, `settle_machine_auction`,
  `relist_machine_auction`; generated closed schemas include `machineId`,
  `reservePriceCents`, `listingId`.
- **Registration / availability predicate.** `sell_machine` order 45 in
  `machineryToolEntries`, `auctionToolEntries` at 634; one registration each,
  phase `M/A/E`, no herd prerequisite.
- **Handler.** `sell_machine.invoke` enforces lien release (`SALE_REQUIRES_LIEN_RELEASE`)
  and `boundMachineIds` (`MACHINE_IN_USE`), computes quote and settlement;
  auction handler enforces lease prohibition, duplicate listing, listing cap,
  reserve and lien release.
- **Engine mutation.** `sellMachine` removes the machine from
  `state.machinery.machines` with `cashAlreadyPosted: true`
  (`equipment-acquisition.ts:47-68`); auction settlement removes it and closes
  the listing.
- **Scheduler / Night caller.** None; disposal is synchronous. Auction noise is
  stream-addressed by seed/day/machine (`machinery.ts#rollBreakdown` analogue at
  1230-1237), so it is deterministic per fixed seed.
- **Persisted state + invariants.** `machineAuctions` listing status and
  `resaleValueCents`/`fullConditionValueCents`; ledger balance and machine-id
  uniqueness checked by `assertStateInvariants` (`invariants.ts:795,842`).
- **Observation / alert.** `get_machinery_status` returns `saleQuoteCents`,
  `fullConditionValueCents`, `conditionAtResaleCents`, `bookValueCents`,
  `estimatedAgeYears` (`machinery.ts:291-295`); auction result data returns
  `grossCents`, `noisePct`, `reserveMet`, fee breakdown.
- **Ledger / NAV settlement.** Both outlets debit cash / credit equipment and
  post gain or disposal loss (`machinery.ts:559-606`; `auction.ts:232-...`);
  `computeDetailedNav` counts the machine once while owned, so no double count
  with cash proceeds.
- **Exact symbols:** `resaleValueAtCondition`, `realisticResaleValueCents`,
  `auctionRealisedGrossCents`, `auctionSettlement`, `auctionHammerWithReserve`,
  `sellMachine`, `sell_machine`, `relist_machine_auction`, `scoreFarmRun`,
  `computeDetailedNav`.
- **Evidence class:** source-verified.

## Gate results

Exposed PASS · Reachable PASS (lien/in-use guards) · Executed PASS · Effective
PASS · Observable PASS · Settled PASS · Repeatable PASS (seeded noise; reserve
forces explicit relist).

**Stage verdict: fully functional.** No blocking finding; MUL-012 records the
helper-name drift as Low.
