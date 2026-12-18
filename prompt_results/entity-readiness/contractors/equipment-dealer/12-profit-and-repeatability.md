# Stage 12 - Profit and repeatability

Fixed evidence parameters: seed `farmbench-audit-equipment-dealer-01`, ruleset `realism_v1` (difficulty `standard`, observability `full`), opening `buildStartingState`, horizon 365 days / 1,460 ticks. Source-only; runtime **not re-probed**. Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Scope

Reconcile the total cost of a dealer purchase (price, options, kit, loan interest, auction/relist) against the machine's value in a fixed-seed season, and check that a second cycle works with a new quote and fresh lead time. Technical support and economic viability are reported separately; no scripted reference or single seed is used as proof.

## Evidence matrix

| Seam | Public tool/action and exact schema | Registration and availability predicate | Handler and engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV settlement | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Purchase cost | `buy_machine` | `M/A/E` | catalog price + option prices | none | `purchaseCostCents` | result | cash/loan | `src/farmbench/tools/registry/machinery.ts#buy_machine` (890-892) | source-verified |
| Loan interest | `buy_machine { financed:true }` | `M/A/E` | 800bps + spread (A 10.5%, B 12%, C 14%) over 1,095 days, daily compounding | `interestAccrualNight` | `TermLoanState.balanceCents` | loan terms | interest debit / term_loan credit | `src/farmbench/engine/finance.ts#accrueTermLoanInterest` (513-569) | source-verified |
| Resale value | `sell_machine` / `get_auction_quote` | `M/A/E` / `*` | `machineSaleQuoteCents` = appraisal; auction hammer from `auctionRealisedGrossCents`; fees 3% + 15,000c transport | none | `resaleValueCents` | quote | proceeds | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` (1905-1910), `#auctionSettlement` (2106-2125) | source-verified |
| Second cycle | `buy_machine` after `sell_machine` | `M/A/E` | new machine id, new purchase sequence, new loan id; the dealer recommendation is re-drawn per day/read id | none | prior order marker keeps the old id from being reused | new result | new posting | `src/farmbench/core/ids.ts#nextMachineId` (251-268), `tests/unit/entity-readiness/contractors-equipment-dealer.test.ts` ED-01 (committed-artifact) | committed-artifact |
| Fixed-seed season value | `scoreFarmRun` | n/a | not run | n/a | n/a | n/a | not measured | n/a | not verified - no runtime probe |

## Reconciliation (source arithmetic, one unit of `row_crop_tractor_150`)

| Item | New | Used |
|---|---|---|
| Listing price | 7,000,000c | 3,675,000c (52.5% of new) |
| Calibration kit (optional) | 35,000c | 35,000c |
| Booked NAV at acquisition (before wear) | 7,000,000c | 1,522,500c |
| Same-day sale quote | 5,250,000c | 1,522,500c |
| Net of 3% commission + 15,000c transport | 5,077,500c | 1,461,825c |
| Immediate round-trip loss | -1,922,500c (-27.5%) | -2,213,175c (-60.2%) |
| First-season interest, B rating (12%, daily) | about 892,500c | about 468,500c |
| One-season break-even earnings needed | > 2.8M cents | > 2.7M cents |

Both paths need several million cents of productive value in the first season just to break even against the spread plus interest, before the 1,095-day loan tail. The used path starts from a mark that is already 58% below its price (EQD-02). Whether a real season earns that back depends on acres, crop mix and use - none of which this source-only audit can price.

## Full trace

1. A purchase costs the catalog price plus options; financing adds about 0.78-1.05M cents of interest in the first year per 7M borrowed, compounding over three years.
2. The asset enters NAV at cost (new) or at the appraisal mark (used), and the first wear tick re-bases the new unit to the appraisal (EQD-02).
3. Selling at the end of the season realizes the appraisal less 3% commission and 15,000c transport; a failed reserve costs another 7,500c.
4. A second cycle is technically supported: after a sale, the same model can be bought again with a fresh machine id, purchase sequence and loan id (committed ED-01 test), and a new day produces a new advice read and draw.
5. Economic viability is not established: one seed, and no run at all here, cannot show a profitable dealer strategy, and the used path's opening mark is structurally adverse. The scripted reference year is deliberately not used as evidence for this counterparty.

## Gate verdicts

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | **Pass** | All cost and value fields are returned. |
| Reachable | **Pass** | Purchase, sale and re-purchase paths exist. |
| Executed | **Pass (source-verified)** | Postings and marks are real. |
| Effective | **Partial** | Value is realized, but the basis asymmetry distorts it. |
| Observable/recoverable | **Pass** | Quotes and settlements are published. |
| Settled/durable | **Pass (source-verified)** | Stage 10. |
| Repeatable/economical | **Repeatable: yes, source-verified. Economical: not verifiable** | No runtime evidence; source arithmetic is adverse. |

## Findings touched

- EQD-02 (High): machinery NAV basis.
- EQD-03/EQD-04 (Medium): financing cap and rate inconsistencies.
- EQD-11/EQD-12 (Low): repeat-order mechanics.

## Verdict

- **Technical support: Partially functional** - a second cycle is supported by source and the committed ED-01 test, with the repeat-order caveats.
- **Economic viability: Not verifiable** - no run was authorized; source arithmetic shows a large dealer spread and material interest, and the used path books far below its price. Neither generic reference profitability nor one seed would establish otherwise.
