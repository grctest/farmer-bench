# Stage 11 — Resale, auction and NAV

**Stage verdict: Partially functional.** Evidence: **source-verified**. No runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` registered once |
| Reachable | PASS | lien guard, in-use guard, leased refusal, reserve gate with enabling tools |
| Executed | PASS | handlers price from engine helpers, post cash/asset once, remove asset, close listings |
| Effective | PARTIAL | same condition truth across outlets; used purchase NAV distortion remains (PH-USED-NAV) |
| Observable and recoverable | PASS | `SALE_REQUIRES_LIEN_RELEASE`, `MACHINE_IN_USE`, `LEASED_MACHINE`, `no sale`/reserve codes; ignored price args echoed |
| Settled and durable | PASS | one balanced posting; post-call invariants; `scoreFarmRun` counts asset or proceeds, not both |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Complete trace

- **Public tool/action + schema:** `sell_machine { machineId, ...priceLabelsIgnored }`; auction tools in `tools/registry/machinery-auction.ts#auctionToolEntries`. Caller price keys (`priceCents`, `reserve` labels) are echoed in `ignoredArgs` via `IGNORED_SELL_MACHINE_PRICE_KEYS`.
- **Registration/availability:** `machineryToolEntries` spreads auction entries once; registry uniqueness; `availableToolsForState`.
- **Handler:** `sell_machine` checks leased, `lienSaleGuard`, `boundMachineIds`; computes `machineSaleQuoteCents` → `auctionSettlement`; posts cash debit, equipment credit, gain/loss; calls `sellMachine(posted,..., {cashAlreadyPosted:true})`; closes auction listings.
- **Effective math (symbols):** `resaleValueAtCondition(asset, condition)` = `fullConditionValue × condition/100`; `realisticResaleValueCents` adds hours/age depreciation + `USED_MACHINE_SALE_HAIRCUT_PCT = 0.25`; `auctionRealisedGrossCents` = `book × conditionFactor × hoursFactor(4000) × ageFactor(4%/yr, floor 0.4) × (1 ± 10% seeded noise)`; `auctionSettlement` applies `AUCTION_COMMISSION_RATE = 0.03` + `AUCTION_TRANSPORT_CENTS = 15,000`; `AUCTION_RELIST_COST_CENTS = 7,500`.
- **Scheduler/Night caller:** `closeMachineAuctionListings` and auction settlement on listing/settle tools; no separate Night mint.
- **Persisted state/invariants:** asset removed from `state.machinery.machines`; listing closed; cash/ledger posted; post-call invariants.
- **Observation/alert:** `get_machinery_status#resaleValueCents`, `#fullConditionValueCents`, `#saleQuoteCents`, `#conditionAtResaleCents`, `#estimatedAgeYears`.
- **Ledger/NAV:** cash + equipment + gain/loss entries once; `scoreFarmRun` sums `machine.resaleValueCents` for held assets and excludes sold assets (proceeds are cash), so never both.
- **Symbols:** `engine/machinery.ts#resaleValueAtCondition`, `#realisticResaleValueCents`, `#auctionRealisedGrossCents`, `#auctionMeetsReserve`, `#auctionSettlement`; `tools/registry/machinery.ts#sell_machine`; `engine/scoring.ts` machinery NAV fold; `engine/lender.ts#lienSaleGuard`.

## Entity-specific checks

- No buyer-supplied price is honoured; gross is engine-derived from persisted condition/hours; private sale, auction and relist consume the same condition truth.
- `resaleValueAtCondition` ignores hours by design while `realisticResaleValueCents` adds them — separate published helpers used correctly by live settlement (per machinery-labor design note).
- Auction constants match the prompt: 3%, 15,000c transport, 4%/yr with 0.4 floor, ±10% noise, 7,500c relist.
- Used-purchase NAV distortion persists (PH-USED-NAV).

## Findings

[PH-USED-NAV](findings-and-fixes.md) (Medium). Back to the [index](README.md).
