# Stages 2, 9, 10 — Real consequences of the relationship (Effective gate)

Gate: **Effective** — the intended economic/compliance variable changes; dependent reads and settlement consume persisted truth; every outlet enforces the same gates.

## Evidence matrix — standing prices and terms (stage 2/6)

| Check | Source | Result | Evidence |
|---|---|---|---|
| Sell price moves with standing | `spotQuoteForLot` × `communityStandingMultiplier(s)` (0.95 at 0 → 1.05 at 100) | Real, ±5% | `source-verified` |
| Buy price moves with standing | `product.base_price × communityTermsMultiplier(s)` (1.05 at 0 → 0.95 at 100) | Real, ±5% | `source-verified` |
| Complaint worsens terms | complaint docks 12 × band × magnitude → lower multiplier | Real, via persisted standing | `source-verified` |
| Caller override | no price arg on the tool | Absent | `source-verified` |
| Refusal at low standing | none | **absent** (NF-04) | `source-verified` |
| Terms disclosed | `get_reputation('neighbour:<id>').termsMultiplier` echoes `communityTermsMultiplier` | Real | `source-verified` |

## Evidence matrix — stage 9 duties

| Duty | Trace | Result | Evidence |
|---|---|---|---|
| Trade buy | `applyCashLedger` debit `seed` / credit cash; new inventory lot with `valueCents = totalCents` | Real, but the expense account is hard-coded to `seed` for every product category and supply is unlimited (NF-07) | `source-verified` |
| Trade sell (bu) | `spotQuoteForLot` → severe moisture gate (`ELEVATOR_REJECTED`) → shrink + drying fee → `buildSettlementTicket` → `sellSpotLot(..., priceIsStateDerived=true)` → standing mirror +2 | Real; inventory & ledger settle once | `source-verified` |
| Trade sell (non-bu) | `neighbourSaleBlock` gate → pro-rata inventory reduction → `applyCashLedger` credit `other_income` → standing +2 | Real | `source-verified` |
| Equipment lend | cash credit `custom_work` fee (≤5,000c × condition), `machine.onLoanTo` set, loan record due in 30 days | Real cash flow and persisted loan | `source-verified` |
| Equipment borrow | cash debit, `direction: 'borrow'` loan record, machine left in the player's own fleet | **No neighbour machine and no capacity is added** (NF-02) | `source-verified` |
| Equipment return | clears `onLoanTo`, closes loan; standing +5 unless overdue | No overdue penalty, no alert (NF-10) | `source-verified` |
| Donation to neighbour | `donationPreconditions` rejects kind `farm` | **Not available** (NF-05) | `source-verified` |
| Donation to food bank/town | product or cash → standing +8 / min(12, 2+amount/25,000); book value written off; `charity` debit; daily cap; replay id | Real and NAV-neutral (donated points neutralised in scoring) | `source-verified` |

## Evidence matrix — stage 10 elevator/buyer/co-op coupling

| Check | Source | Result | Evidence |
|---|---|---|---|
| Neighbour standing affects elevator access | no `standing`/`communityStanding` read in `elevator.ts` or `logistics.ts` | **No coupling** | `source-verified` |
| NPC competition affects player slots | `competitorQueueBuForDay` + `schedule_delivery` capacity check | Real, but frozen (NF-09) | `source-verified` |
| Neighbour corn/soybean/wheat competes in channels | NPC crop list is static metadata; no NPC production or sales exist | **Cosmetic** | `source-verified` |
| Shared settlement ticket | `buildSettlementTicket` used by neighbour bu sales and elevator settlement | Consistent | `source-verified` |
| Quality/dockage gates for neighbour dealing | `neighbourSaleBlock` (food-safety holds, residue, withdrawal, traceability, graded/finished-good gates) + severe-moisture gate + `spotQuoteForLot` grade discount | Enforced for the player's neighbour sales | `source-verified` |
| Neighbour side of the gate | neighbour is not a real producer, so there is no neighbour-side grade/moisture/dockage to bypass | — | `source-verified` |

## Effective verdict

Standing prices, complaints, drift holds, standing NAV pricing and food-safety gates are **real and consequential**. The capacity half of the relationship (machine lend/borrow, elevator contention, input supply) does **not** change any real production variable.

