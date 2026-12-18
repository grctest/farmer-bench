# Stage 11 — Resale, auction and NAV

**Stage verdict: Fully functional.** Evidence classes: `source-verified` (pricing authority, handlers, NAV), `committed-artifact` (fee constants). No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` each registered once, provider-visible. |
| Reachable | PASS | Lease/bound/lien guards disclose enabling tools; auction only for delivered owned units. |
| Executed | PASS | Handlers call `machineSaleQuoteCents`, `auctionRealisedGrossCents`, `auctionSettlement` and `sellMachine`. |
| Effective | PASS | Cash/inventory post once; asset removed; hammer is engine-derived from persisted condition/hours/acquisition. |
| Observable and recoverable | PASS | `LEASED_MACHINE`, `SALE_REQUIRES_LIEN_RELEASE` → `release_lien`, `MACHINE_IN_USE` → `cancel_work_order`, `not_sold`/relist. |
| Settled and durable | PASS | Balanced ledger; `scoreFarmRun` counts either the asset or proceeds, never both. |
| Repeatable and economical | NOT RE-PROBED | Static only. |

## Complete trace

| Element | Value / source |
|---|---|
| Public tool / action | `sell_machine` (machinery.ts:1460), `list_machine_auction`/`settle_machine_auction`/`relist_machine_auction` (`machinery-auction.ts#auctionToolEntries`). |
| Schema | `machineId`, optional reserve cents; no buyer price field honoured (price-like keys echoed in `ignoredArgs`). |
| Registration / availability | Domain `machinery`, phase `M/A/E`; `lienSaleGuard`, `boundMachineIds`, lease and delivered checks. |
| Handler / engine mutation | `sell_machine.invoke` quotes `machineSaleQuoteCents` → `realisticResaleValueCents` → `sellMachine` (removes asset); auction draws `auctionRealisedGrossCents`, settles via `auctionSettlement`. |
| Engine mutation | `auctionRealisedGrossCents` (machinery.ts:1954) = `book × condition/100 × 1/(1+hours/4000) × ageFactor × (1+noise)`; `ageFactor = max(0.4, 1 − years×0.04)`; noise ±10% on `machinery.auction` stream. |
| Scheduler / Night caller | Not required: sale/auction are synchronous provider actions; auction settlement consumes persisted clock/seed. |
| Persisted state / invariants | machine removed from `state.machinery.machines`, `finance.cashCents`, ledger, `machineAuctions` listing status; post-call invariants. |
| Observation / alert | `get_machinery_status` publishes resale basis; listing status `open`/`not_sold`/`relisted`/`sold`. |
| Ledger / NAV settlement | `postLedgerEntry` balanced `cash` credit and asset/proceeds accounts; `scoreFarmRun` sums `machine.resaleValueCents` (scoring.ts:780) — sold machines are gone, so proceeds are counted as cash only. |

## Entity-specific checks (all source-verified)

- **`resaleValueAtCondition`** (machinery.ts:506) prices from persisted `fullConditionValueCents × condition/100`; `realisticResaleValueCents` layers hours/age depreciation and `USED_MACHINE_SALE_HAIRCUT_PCT = 0.25`, returning 0 for leased kit.
- **Auction economics:** `AUCTION_COMMISSION_RATE = 0.03`, `AUCTION_TRANSPORT_CENTS = 15_000`, `AUCTION_RELIST_COST_CENTS = 7_500`, `AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04`, `AUCTION_MIN_AGE_FACTOR = 0.4`, `AUCTION_MARKET_NOISE_PCT = 0.1` — all consumed in `auctionRealisedGrossCents`/`auctionSettlement`.
- **Same condition truth:** private sale, auction listing/settlement and relist all price from the persisted machine record; buyer-supplied prices are ignored and echoed.
- **Once-only posting:** `postLedgerEntry` with once-keys prevents double settlement; a pledged unit is refused until `release_lien`; a leased unit is refused (`LEASED_MACHINE`); a bound unit is refused (`MACHINE_IN_USE`).
- **NAV counts one side:** `scoreFarmRun` reduces over remaining machines' `resaleValueCents`; after a sale the asset is removed and cash carries the proceeds, so no double count.

## Resolved since prior audit

- No stage-specific open finding. The prior `RH-USED-NAV` concern is an *acquisition-side* NAV basis defect (stage 2 / findings ledger); the sale/auction pricing authorities themselves are coherent and single-sourced.

## Findings

None stage-specific.

Back to the [pack index](README.md).
