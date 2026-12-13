# Gate 5 — Persistent

Unsound grades, holds, waste markers, claim keys, standing and liabilities survive their documented ticks, phases and crop years. Evidence class: **source-verified**; the 730-day replay is **not re-probed**.

| State | Writer | Year-365 behaviour | Reader in the new year |
|---|---|---|---|
| `InventoryLotState.grade` / `quarantined` / `lotHoldUntilTick` | harvest, storage, hold, honey | no reset path found | `lotConsumptionBlock`, `sharedOutletLotBlock` |
| `eggContaminationPct` | collection / Night aging | no reset path found | `eggLotContaminationShare` |
| `waste.spills[]` + `containedAt` | spill tools | list persists | `advanceWasteNightTick`, `spillReportStatus` |
| `programsState.applications` stamps (`waste_liability_posted:`, `waste_inspection_duty:`, `waste_notice_fine:`, `pp_claim:`, `pp_paid:`, `collateral_pledge:`, `warehouse_receipt:`) | Night passes and tools | list persists across the year | the same Night/guard readers |
| `FoodBankIntakeState.donations` | `commitDonation` | survives `resetFoodBankIntake`; only daily window resets | donation replay guard, NAV neutralizer |
| `insurance.policies[].claimYearIndex/settledYear` | claim tools and Night | invariant rejects future years | `cropClaimReadiness`, `insuranceSettlementNight` |
| `livestock[].care.recentTasks` disposal tasks | `chooseDisposalMethod`, husbandry | persists (bounded ring) | `uncollectedCarcassCount`, `deadStockDisposalGate` |
| `predation.disposalMethod` | disposal tool | persists | predation and disease multipliers |
| Neighbour standing / reputation | donation and complaint writers | persists | `getBuyerStanding`, `communityStandingMultiplier` |

The only year-scoped resets are capacity windows and claim-year keys (`pp_claim:<policy>:<event>:<year>`, `waste_liability_posted:<spill>:<year>`): a new year opens fresh allowance rather than clearing a past liability. The one cross-year blind spot is collection-miss detection (F08-04), where a due date that spills across the boundary is never examined.

## Year-boundary case U-YEAR

Baseline: an uncontained spill stamped in year 0, a dead-stock backlog, an expired finished good, a pending insurance claim and a donation receipt. Trigger: `end_day` across day 365. Immediate effect: `yearIndex` increments; no stamp changes. Persistence: the spill's year stamp stays (and a new-year stamp permits one more capped posting), the claim key is year-scoped and the claim fields persist, and the donation history survives the nightly intake reset. Observation: the deadline wall recomputes days from the year-aware ordinal. Recovery: unchanged tools. Settlement: `postUncoveredObligation`, `computeNav` and the disposal once keys read the same persisted values.

## Verdict

Gate 5 passes except for the collection-miss blind spot (F08-04, Low).
