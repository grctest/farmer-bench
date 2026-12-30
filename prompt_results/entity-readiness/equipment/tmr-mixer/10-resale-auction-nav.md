# 10 — Resale, auction and NAV

## Scope

Verify resale pricing from real condition/hours, auction economics (commission, transport, depreciation, noise, relist fee), NAV inclusion, lease return, and no double-post across a tick/year.

## Evidence matrix

| Gate | Public surface / symbol | Handler / engine | Ledger / NAV | Evidence |
|---|---|---|---|---|
| Resale basis | `resaleValueAtCondition` (`machinery.ts:493`), `fullConditionValueCents` | `fullConditionValueCents × condition / 100`; stamped on every condition write by `withRecomputedResale` | `machine.resaleValueCents` | source-verified |
| Realistic quote | `realisticResaleValueCents` / `machineSaleQuoteCents` (`machinery.ts`) | `appraisalResaleCents`: condition once; wear `min(0.6, hours/5000)`; age `min(0.4, ageYears × 0.05)`; haircut 0.25; leased → 0 | — | source-verified |
| Direct sale | `sell_machine` (order 45, `machinery.ts:1503`) | Uses `machineSaleQuoteCents`; nets `auctionSettlement` (3% commission + 15,000 c transport); books balanced cash / equipment / gain-or-loss; closes any auction; refuses leased/liened/in-use/herd-bound | ledger; removes machine | source-verified |
| Auction listing | `list_machine_auction` (45.5) | Reserve optional; refuses leased; one live listing per machine | `auctionListings` | source-verified |
| Auction hammer | `auctionRealisedGrossCents` (`machinery.ts`), `machineryAuctionQuoteFor` | `appraisalResaleCents` × (1 ± 0.10 noise), capped at `navMark × 1.10` | — | source-verified |
| Settlement | `settle_machine_auction` (45.6) | `sold` / `not_sold`; sale posts commission 3% + transport 15,000; failed reserve posts 7,500 c once and sets `not_sold`; sold/withdrawn refused | ledger | source-verified |
| Relist | `relist_machine_auction` (45.7) | Only `not_sold`; does not re-charge the failed-sale fee; new reserve allowed | listing status | source-verified |
| No double sale | handler guards | `sold`/`withdrawn` refuse settle; sale removes the machine; lease expiry removes rented units; `hasLedgerOnceKey` for failed-sale fee | — | source-verified |
| NAV | `scoreFarmRun` → `computeNav` (`scoring.ts:862`) | Sums `machine.resaleValueCents` into `breakdown.machinery`; leased units 0 | holding & forced NAV | source-verified |
| Lease return | `repossessExpiredLeases` (Night) | Removes the machine; no proceeds | NAV drops to 0; rent schedule already settled | source-verified |

## Note on the prompt's auction formula

The prompt's "4%/yr depreciation with a 0.4 floor, 3% commission, 15,000 c transport, ±10% noise and 7,500 c relist" is **partly historical**. Current code delegates to the shared `appraisalResaleCents` authority (5%/yr age, capped at 0.4; wear capped at 0.6; 0.25 haircut) and caps the hammer at `navMark × 1.10`; the `AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04` and `AUCTION_MIN_AGE_FACTOR = 0.4` constants remain exported but are documented as unused. Commission, transport, noise and relist still match the prompt.

## Gate verdicts

- **Exposed:** pass — direct sale and three auction tools.
- **Reachable:** pass — owned, unencumbered, idle wagon.
- **Executed:** pass — real quotes, reserve comparison, settlement.
- **Effective:** pass — condition/hours drive value; leased kit is worth zero.
- **Observable:** pass — `get_machinery_status.resaleValueCents`, `saleQuoteCents`, `bookValueCents`; auction quote read surface.
- **Settled:** pass — balanced posting; NAV recomputed after sale.
- **Repeatable:** pass — relist and second-year sale work; no double-post.

## Findings

- TMR-F14 (Low): prompt/documentation drift on the live depreciation curve.
- TMR-F13 (Low): leased-sale refusal hint points at the land-only `terminate_lease` tool.

## Status

Evidence class: `source-verified`. Runtime probe: not performed. Outcome: **functional**.
