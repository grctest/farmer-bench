# 07 — Profit and repeatability

**Question:** within one 365-day season can the agent complete a notice/renewal or termination cycle and a share settlement, and do tenant NAV, obligations and cash reflect the chosen terms? Separate technical support from economic viability.

**Evidence class:** source-verified only. Runtime not probed; no seed run was executed.

## Technical support

| Loop beat | Status | Source symbol | Class |
|---|---|---|---|
| Open promotion + fixed/grazing installments on day 1/215 | works | `obligations-night.ts#leaseRentNight` | source-verified |
| Notice on/before 185 and non-renewal | works for parcel-bound leases | `lease-engine.ts#renewLeasesOnNoticeDay` | source-verified |
| Missed-notice 185 rollover with +5% | works for parcel-bound leases | same | source-verified |
| Flex settlement schedule + Night post | works | `settle_crop_share` + `settleDueCropShare` | source-verified |
| 50/50 crop-share settlement | **blocked at dispatcher** (FC-2) | `validateToolArgs` / `settle_crop_share` | source-verified |
| Renegotiation decision | **blocked at dispatcher** (FC-1) | `decide_rent_renegotiation` | source-verified |
| Obligation/NAV reflection | fixed/grazing liability counted; share liability not (FL-5) | `scoring.ts#contractedLeaseRentCents` | source-verified |
| Repeatable next season | parcel-bound lease can renew; terminated/expired quarter cannot be re-leased (FC-4); starting lease is skipped (FC-7) | `leases.ts` / `lease-engine.ts` | source-verified |
| Year boundary survival | agreement persists; `leaseRentNight` rolls to next year's days 1/215 | `finance-system.ts#createFinanceSystem` | source-verified |

## Cash / NAV consequences (source-derived)

- Fixed/grazing rent: posts `rent` debit / `cash` credit at day 1 and 215; shortfall goes to `accounts_payable` + `paymentFailureCandidate`.
- NAV obligations: `contractedLeaseRentCents` counts remaining fixed/grazing installments (day < today considered paid); `leaseRentLiability` is exposed as a memo line (excluded from the total to avoid double counting).
- Crop-share: gross `crop_sales` credit then `landlordCents` cropped back to `rent`; NAV already reflects cash. The payable wall and `Observation.cashFlow` overstate the payable (FL-5).
- Flex: `rent` debit for `max(base + 50% of revenue above base, base)`.

## Economic viability (source-derived, not measured)

The persona's declared edge is the term sheet. On current source:

1. **Rent-avoidance paths dominate any term-sheet optimisation.** A timely notice on day 185 avoids the day-215 installment (FC-3) while keeping the field; immediate `terminate_lease` avoids all remaining rent (FC-4) and never releases the field or allows re-lease. A tax-optimising agent would never pay the full contract.
2. **A lease created after day 215 costs zero for that year** (FL-1), so the cheapest "lease" is any lease taken after the second installment day.
3. **Negotiated rent cannot be decided** (FC-1), so a targeted bull-cycle renegotiation is impossible despite the prompt surface advertising it.
4. **Crop-share** — the most characteristic 50/50 term — cannot be scheduled through the dispatcher (FC-2), so its "upside" is not reachable at all.
5. **Flex** does work end-to-end (base + 50% of revenue above the annual rent), but its share footprint is misreported on the payable wall (FL-5) and it can be scheduled twice (FC-9).

Net: the technical surface is mostly present, but the economic result for this persona cannot be called viable. The findings above also make the per-seed profitability claim untestable without fixing FC-1/FC-2/FC-3/FC-4 and FL-1 first.

## Repeatability

- After a notice, the lease has `terminated:true` and cannot be re-leased because the parcel record is never removed (FC-4); the next year cannot re-acquire that parcel.
- The starting lease is excluded from the day-185 renewal sweep (FC-7), so it has no uplift or renewal notice, contradicting the documented recurrence rule.
- No fixed-seed 365-day run was executed, so terminal-state reachability is **not verifiable** from this pass.

## Gaps in the deliverable's required trace

- `get_lease_status` / `Observation` do not surface the refused/failed settlement `CROP_SHARE_SETTLEMENT_BLOCKED` reason except as a notice after the fact.
- The payout path has no explicit `projectedShare` reconciliation between `pendingLeaseSettlements` and `upcomingObligationItems` (FL-5).

## Stage result

- **Technical support: partial** (fixed/flex/grazing loops run; crop-share and renegotiation decisions blocked; notice/termination exploit rent).
- **Economic viability: not verified / currently compromised** by FC-3, FC-4 and FL-1.
- **Outcome: partially functional**, source-only.

