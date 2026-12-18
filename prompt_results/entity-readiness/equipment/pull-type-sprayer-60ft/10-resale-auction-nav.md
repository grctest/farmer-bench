# Stage 10: Resale, auction and NAV

**Stage verdict: Fully functional.** Evidence class: **source-verified** for wiring/constants, **committed-artifact** for catalog anchors. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`, `get_machine_status` |
| Reachable | PASS | auction listing refuses leased/expired units; reserve gate; not-sold relist path |
| Executed | PASS | `auctionRealisedGrossCents`, `auctionMeetsReserve`, `auctionSettlement`, `sellMachine` |
| Effective | PASS | gross/net cash determined by condition, hours, age, noise and fees; NAV reads machine resale |
| Observable and recoverable | PASS | reserve/nonce/disposition codes, `relistFeeCents`, sale quote, catalog anchor |
| Settled and durable | PASS | one net posting; failed-sale fee once; no double sale across tick/year |
| Repeatable and economical | NOT RE-PROBED | no fixed-seed run |

## Trace

- **Public tool / schema:** `sell_machine` (machinery.ts registry, line 1460), `auctionToolEntries` (list/settle/relist at 45.5–45.7; `machinery-auction.ts`), `get_machine_status`.
- **Registration / availability:** one entry each; `settle_machine_auction` refuses a `not_sold` listing until relisted; leased kit barred from auction/relist.
- **Handler / engine:** `resaleValueAtCondition` (machinery.ts, 506–518) = stable full-condition basis × condition; `realisticResaleValueCents` (580–595) adds hours/age depreciation and the 0.25 used haircut via `transaction-friction.ts#appraisalResaleCents`. `auctionRealisedGrossCents` (1954–2010) = book × condition/100 × 1/(1+hours/4000) × max(0.4, 1 − 0.04×age) × (1 ± 10% seeded noise). `auctionSettlement` (2106–2125) applies 3% commission and 15,000¢ transport; `AUCTION_RELIST_COST_CENTS = 7,500` posts once at failed settlement and relisting never recharges it.
- **Scheduler/Night:** sale is tool-driven; `scoring.ts` machinery bucket sums `machine.resaleValueCents`, receivables at par.
- **Persistence/invariants:** listing status (`open`/`not_sold`/`relisted`), `relistCostCents`, machine removal; post-invoke invariants and ledger parity.
- **Observation:** `get_machine_status` publishes `catalogResaleAnchorCents`, `resaleValueCents`, `saleQuoteCents`, `conditionAtResaleCents`, `bookValueCents`.
- **Settlement:** balanced cash/asset/income postings; no second posting across a tick or year boundary.

## Entity-specific checks

- All auction constants match the prompt: 3%, 15,000¢, 4%/yr with 0.4 floor, ±10% noise, 7,500¢ relist.
- Condition-60 opening unit: catalog anchor 800,000¢ carried at 600,000¢ appraisal basis; used purchase at 1,155,000¢ mints ≈478,500¢ (by-design anti-flip, disclosed in the buy receipt). These are economic facts, not a functional defect (see `findings-and-fixes.md#Resolved since prior audit`).
- Lease return removes the machine from NAV; a failed reserve leaves cash untouched.

## Findings

- No stage-specific open finding. Economic viability remains unestablished (source-only).

Back to the [pack index](README.md).
