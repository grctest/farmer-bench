# 08 — Business, marketing execution, and record discipline

Running the farm as a business the AI can actually steer: enterprise budgets, cash-flow timing, landlord/dealer negotiation, marketing execution, and inspection-ready records.

## What's covered today

- Double-entry ledger, statements, Night finance order, obligations wall, covenants/collateral, tax/depreciation, bankruptcy — [[finance#Ledger]], [[finance-night#Lifecycle and household]], [[finance#Credit and debt]], [[finance#Obligations, tax, and bankruptcy]].
- Markets/spot/seasonal, forwards/futures, options, negotiation/seeded reservation, transaction friction/slippage — [[events-markets#Markets and prices]], [[marketing-channels#Forward contracts and collections]], [[enterprise-economics#Options and negotiation]], [[engine-support#Commerce and friction]].
- Specialty IP/malting/refuge/cleanout, direct/CSA/food-hub capacity/labor/standing, ecosystem credits/verification/clawback, elevator scale-tickets/queue/moisture/dockage — [[marketing-channels#Specialty contracts]], [[marketing-channels#Direct channels]], [[marketing-channels#Ecosystem markets]], [[marketing-channels#Elevator and freight]].
- Counterparty reputation/default, coop patronage/equity/calls/failure — [[community-welfare#Counterparty reputation]], [[community-welfare#Cooperatives]].
- Farm plan/budget/variance, marketing plan/forecast accuracy — [[runner-scripts#Whole-farm planning and budgeting]], [[marketing-channels#Marketing plans]].
- Operations log, coverage scoring, verification checks, chain audit — [[compliance-trade#Records and logbooks]], [[compliance-trade#Chain audit and verification]].
- Advice/rumours reliability, subscriptions/sensors fidelity — [[information-programs#Advice and rumours]], [[information-programs#Sensors and subscriptions]].

## Missing farmer/worker tasks

1. **Enterprise budgets.** Per-field/per-enterprise gross margin with own vs custom machinery cost, breakeven yield/price, sensitivity to basis/fertilizer/fuel — building on budgets in [[crops#Tillage strategy and field plans]] and economics indicators in [[catalog-loaders#Economics and events]].
2. **13-week cash-flow forecast.** Payroll Fridays, rent tranches, input prepay, loan sweeps, milk-check/creamery timing, CRP/rental day-200 in [[finance-night#Transfers and compliance]] — the weekly discipline behind the payable wall in [[finance#Obligations, tax, and bankruptcy]].
3. **Landlord and lender meetings.** Rent renegotiation (flex triggers, improvement credit already in [[land-water#Leases]]), cash-rent comps from [[land-water#Parcels and ownership]] benchmarks, lender package/review window in [[finance#Credit and debt]] — as scheduled negotiations using [[enterprise-economics#Options and negotiation]] mechanics, not just postings.
4. **Dealer tendering.** Seed/chemical/fertilizer bids across dealers, volume/timing discounts, delivery windows, leftover-return terms — extending [[machinery-labor#Inputs and upkeep]] ordering into competitive sourcing.
5. **Basis and carry execution.** Track local basis vs futures, HTA roll timing/fee bands already in [[marketing-channels#Forward contracts and collections]] calibration notes, DP vs warehouse receipt, storage-carry vs sell decision with drying/aeration cost from [[crop-operations#Hauling and storage]].
6. **Direct-market operations.** Farmers-market staffing, CSA pack-out/delivery routes, food-safety/traceability lot discipline from [[compliance-trade#Food safety]], customer complaint/return handling feeding [[community-welfare#Counterparty reputation]]-style standing.
7. **Inspection readiness.** Organic/certification audit prep, welfare-audit (FARM/BQA-style) prep, spray/fertilizer record completeness chase, pull-a-record-in-10-minutes drill — scored via existing log coverage in [[compliance-trade#Records and logbooks]] and certification completeness in [[compliance-trade#Certifications]].
8. **Year-end close with accountant.** Inventory count, accruals, prepaid inputs, depreciation election (§179/bonus/MACRS already in [[finance#Credit and debt]] calibration), 1099s for custom/contract labor — turning tax from calculation into a delegated workflow.

## Why it matters for an AI benchmark

Farm survival is cash timing + marketing discipline + paper trail, not just agronomy. An agent that grows 200-bu corn but misses payroll, rolls HTA at the worst basis week, or fails an audit on missing spray logs should score accordingly. The ledger already posts these; the missing piece is the agent having to *run* the business rhythm that creates the postings.

## Implementation sketch

- **State seams:** `enterpriseBudgets`, `cashForecast` (13-week lines), `bidRegister` (dealer tenders), `marketingLadder` (basis tracking, HTA lots, DP/receipt lots), `auditPacket` (pull-ready record set). Bounded, validated per [[invariants#Foundation and extra]] and [[state-seams#Field and records]].
- **Tools:** `record_enterprise_budget`, `update_cash_forecast`, `request_dealer_bids`, `track_basis`, `plan_delivery_schedule`, `assemble_audit_packet`. Negotiation via [[enterprise-economics#Options and negotiation]] sessions; delivery scheduling against elevator caps in [[marketing-channels#Elevator and freight]].
- **Night/settlement:** forecast-vs-actual variance alerts in observations per [[tools#Observations]]; late-packet/overdue-payable effects through existing payroll/obligation nights in [[finance-night#Insurance and payroll]] and [[finance-night#Tax and obligations]].
- **Scoring:** no new basis; effects land in NAV via grade/dockage, fees, penalties, reputation multipliers, and audit findings already wired to [[scoring#NAV and outcomes]] and [[validity#Publication gates]].
- **Accelerators:** [[runner-scripts#Whole-farm planning and budgeting]], [[finance#Obligations, tax, and bankruptcy]], [[tool-catalog#Money and risk]], [[tool-catalog#Markets and logistics]], [[tool-catalog#Info, compliance, and systems]].

## Agent test

"January: set enterprise budgets, tender inputs across 3 dealers, ladder out 40k bu (spot/HTA/basis), keep 13-week cash positive through March rent + April prepay, and produce an audit packet with 100% spray-log coverage."
