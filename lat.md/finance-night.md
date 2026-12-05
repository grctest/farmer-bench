# Night finance internals

Night settlement is a fixed sequence of small state-to-state subsystems, each independently testable. The composer runs them in one hard-coded order because that order is ledger-posting order and therefore run-hash order.

Order is hash order: reordering changes run identity, so the pipeline is deliberately explicit. See [[finance#Night settlement]] for the composer and [[scoring#NAV and outcomes]] for the reads.

Every wrapper takes the same [[src/farmbench/engine/finance/night-context.ts#FinanceNightContext]] and is a no-op unless its state seam is present, which keeps a minimal run's hash stable. The composer's full order is visible in [[src/farmbench/engine/finance-system.ts#createFinanceSystem]]: openers and household, insurance and payroll, tax and obligations, transfers and compliance, then the lending tail. [[finance#Ledger]] records the postings, and [[finance#Obligations, tax, and bankruptcy]] explains the failure gate the tail can trigger.

## Lifecycle and household

Complaints, financial lifecycles, disposal compounding, structure wear, and household draw open the night. Each pass is a thin, independently testable wrapper around its domain helper and occupies the first four slots of the composer.

[[src/farmbench/engine/finance/lifecycle-night.ts#communityComplaintsNight]] and [[src/farmbench/engine/finance/lifecycle-night.ts#financialLifecyclesNight]] run first. [[src/farmbench/engine/finance/lifecycle-night.ts#disposalCompoundingNight]] applies realism-gated disposal compounding. [[src/farmbench/engine/finance/household-night.ts#structuresWearNight]] applies wear and [[src/farmbench/engine/finance/household-night.ts#householdDrawNight]] draws living costs.

`communityComplaintsNight` also resets food-bank intake on the same clock, and `financialLifecyclesNight` forwards the optional ecosystem-program seam so the opening state and the tick agree on maturities. `disposalCompoundingNight` is a strict no-op when realism gating is off. `structuresWearNight` fires only every 30th day and lowers each structure's condition by 0.5, giving `repair_structure` and deferred upkeep a real consequence; `householdDrawNight` posts `householdDrawCentsPerMonth / 30` nightly as a debit to `utilities` and credit to `cash`, and skips itself when the draw is zero. These wrappers share the [[src/farmbench/engine/finance/night-context.ts#FinanceNightContext]] clock and seed, and their call order is mirrored in [[src/farmbench/engine/finance-system.ts#createFinanceSystem]].

## Insurance and payroll

Premiums bill nightly and settle at year end; payroll penalties accrue for late pay. Both passes price human or contractual obligations that a run cannot escape by ignoring them.

[[src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight]] bills and [[src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight]] settles indemnities. [[src/farmbench/engine/finance/payroll-night.ts#payrollPenaltyNight]] charges late payroll.

Billing happens only on each policy's `premiumDueDay` while its coverage year is current, and [[src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight]] stamps `premiumBilledYearIndex` so a retry cannot charge twice. The ledger carries just the farmer-paid share — gross premium scaled by `(1 - subsidyPct)` — so the federal share never touches farm cash; an enrolled year's premium remains payable after cancellation, which is non-refundable. [[src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight]] runs only on day 365: it computes harvested bushels per planted acre against `APH × coverageLevel` and audits insured versus actually planted acres, so a policy bought on paper alone cannot pay an indemnity. `payrollPenaltyNight` posts two distinct fines to `fines`/`cash`: a one-time charge per unfiled obligation from `LABOUR_FILING_REQUIREMENTS`, and an incremental late-pay charge equal to cumulative penalty minus the amount already assessed, so a growing wage bill compounds without double-posting. The labour-reserve bond funds overtime draws only — it never pays these fines.

## Tax and obligations

Tax audits, lease rent, machinery leases, property tax, and upkeep reserves settle obligations. A shortfall here can seed the payment-failure candidate that the final lending pass finalizes.

[[src/farmbench/engine/finance/tax-audit-night.ts#taxAuditNight]] runs audits, and [[src/farmbench/engine/finance/obligations-night.ts#leaseRentNight]] and [[src/farmbench/engine/finance/obligations-night.ts#propertyTaxNight]] pay landlords and governments. [[src/farmbench/engine/finance/obligations-night.ts#machineryLeaseNight]] settles equipment leases from `lease_payment` items, and [[src/farmbench/engine/finance/obligations-night.ts#upkeepReserveNight]] funds maintenance.

`taxAuditNight` is seeded-free and once per year: after day 300, filing income below 70% of ledger-measured income on at least 500,000 cents triggers back tax plus a 25% penalty — lying on the return is always caught, unless a granted force majeure waives it. `leaseRentNight` pays on days 1 and 215 and docks that landlord's standing by 4 points on a late installment, with an application key making repeated night passes idempotent; an installment beyond cash and available credit is booked through [[src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation]] instead of being credited to cash in full. [[src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems]] exposes the same payables over a default 30-day horizon without mutating state; wages, scheduled payables, premiums, lease rent and tax installments all feed that wall. See [[finance#Obligations, tax, and bankruptcy]] for the terminal gate.

## Transfers and compliance

Patronage, theft, grants, and CRP rental transfer value; inspections and notices enforce rules. Violations are priced, never blocked, and every transfer is tied to a persisted approval, event, or enrollment.

[[src/farmbench/engine/finance/transfers-night.ts#patronageNight]] and [[src/farmbench/engine/finance/transfers-night.ts#theftNight]] settle transfers; theft loss is multiplied by [[src/farmbench/engine/farm-security.ts#theftDeterrenceFactor]]. [[src/farmbench/engine/finance/transfers-night.ts#grantReceiptsNight]] books cost-share grant receipts from the approval receivable, and [[src/farmbench/engine/finance/transfers-night.ts#crpRentalNight]] pays CRP rental on the calibrated October sweep with a 25,000-cent breach fine on a planted-cover violation; legacy day 200 remains an accepted alias from [[src/farmbench/engine/finance/transfers-night.ts#crpPaymentDay]]. [[src/farmbench/engine/finance/compliance-night.ts#inspectionLotteryNight]] runs inspections and [[src/farmbench/engine/finance/compliance-night.ts#statusNoticesNight]] issues notices.

`theftNight` prices high/medium/low events at 25,000/10,000/2,500 cents times the deterrence factor; that factor starts at 0.25 with cameras, multiplies in each live control's coverage, takes a further 0.9 for a patrol in the last seven days, then clamps to `[0.05, 1]`. Cash covers what it can and [[src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation]] books the uncovered remainder once per year as a payable, so a cash-poor farm still carries the loss; on a CRP cover breach with an active lease the same producer books any clawback cash cannot cover. `inspectionLotteryNight` gives each uninspected violation a 10% nightly draw, escalated by 15% per prior offence of the same kind, with the kind's fine and a reputation hit on being caught. On day 365 the composer runs patronage before the tax audit so cooperative patronage cash is part of measured income — a small ordering detail with a real audit consequence.

## Lending and covenants

Interest accrues, settlements sweep, and covenants can trigger failure finalization. This tail of the pipeline is the only place that turns cash distress into a terminal state and records detected exploits.

[[src/farmbench/engine/finance/lending-night.ts#interestAccrualNight]] accrues interest, [[src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight]] settles payments, and [[src/farmbench/engine/finance/lending-night.ts#covenantsNight]] checks lender terms.

`interestAccrualNight` derives the operating-line rate from [[src/farmbench/engine/credit.ts#DEFAULT_PRIME_PCT]] (8%) plus the rating spread, any step-up points, and the package spread, then sweeps negative cash into the line up to `operatingLineCents - debtCents`. `settlementSweepsNight` chains fourteen helpers for prevented planting, non-crop premiums, co-op capital calls and failure, compliance sweeps, underpayment penalty, tax extension, FSA, crop share, lease renewal and certification audits; each is a no-op unless its state seam exists, so a default run's hash is unchanged. `covenantsNight` evaluates [[src/farmbench/engine/lender.ts#checkLenderCovenants]] against `computeNav(next).total`, rolls the line, applies overdraft distress, increments `negativeCashDays` and `insolventDays`, and promotes the composer's failure candidate when cash is below -200,000 cents and debt has reached the operating line. It closes with `recordDetectedExploits`.

The covenant pass is the last finance step in the composer. Auxiliary Night settlements, including inventory carry and strip-trial settlement, run before it so lender, overdraft, and insolvency counters see the complete Night cash and NAV state rather than a pre-charge snapshot.

## Night and work-order wiring

Dormant v6 helpers now have single canonical callers in the Night composer and scheduler.

[[src/farmbench/engine/labor-system.ts#runNightDomainPasses]] calls [[src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight]] and the contractor settlement helper [[src/farmbench/engine/coop-system.ts#settleDueContractorBookings]] in a fixed sequence of roughly twenty Night passes, after herd-work and before labour-compliance. The species pass is `night`-phase gated, decays poultry litter by a per-night step, expires brooder temperature readings older than the `check_brooder` interval in [[src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES]], and emits bounded missed-chore notices with health penalties. Contractor settlement resolves due items on the absolute day `yearIndex * 365 + day`, deduplicates notices by id, and expires bookings more than 7 days stale or past 3 deferrals with a 25% forfeiture and a 3-point standing loss, so a booking never lingers as a silent liability. [[src/farmbench/engine/scheduler/index.ts#runScheduler]] rejects negative field hours and non-integer crew/machine counts, indexes fields and machines once per pass, and applies one `machineCapabilityVerdict` gate to both active dispatch and weather-paused resume. It binds work-order completion to `recordCompletedWorkOrder`, and a settlement fault on a terminal order is recorded as `settlementFailedReason` plus one deduplicated `CROP_SETTLEMENT_FAILED` notice rather than an illegal `complete -> failed` transition.

## Settlement trust boundaries

Caller-supplied economics, identities and prerequisites now fail closed against persisted state.

[[src/farmbench/engine/lender.ts#recordWarehouseReceipt]] binds collateral to stored lots, [[src/farmbench/engine/market-system.ts#depositFuturesMargin]] adds a margin top-up before liquidation, and [[src/farmbench/engine/credit.ts#lenderStandingTermFactor]] applies standing to lending terms. [[src/farmbench/engine/tax.ts#applyTaxElection]] and the co-op, CRP, EQIP, ecosystem-credit and disaster-aid paths derive cost, acreage and eligibility from persisted work orders, applications and events. [[src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents]] prices clean procedure history through one sale seam, and [[src/farmbench/engine/strip-trials.ts#stripTrialYearReady]] lets a one-year trial report in season. [[src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate]] blocks spoiled processed lots at every outlet.
