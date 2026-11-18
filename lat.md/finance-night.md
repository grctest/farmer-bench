# Night finance internals

Night settlement is a fixed sequence of small state-to-state subsystems, each independently testable.

Order is hash order: reordering changes run identity, so the pipeline is deliberately explicit. See [[finance#Night settlement]] for the composer and [[scoring#NAV and outcomes]] for the reads.

## Lifecycle and household

Complaints, financial lifecycles, disposal compounding, structure wear, and household draw open the night.

[[src/farmbench/engine/finance/lifecycle-night.ts#communityComplaintsNight]] and [[src/farmbench/engine/finance/lifecycle-night.ts#financialLifecyclesNight]] run first. [[src/farmbench/engine/finance/lifecycle-night.ts#disposalCompoundingNight]] applies realism-gated disposal compounding. [[src/farmbench/engine/finance/household-night.ts#structuresWearNight]] applies wear and [[src/farmbench/engine/finance/household-night.ts#householdDrawNight]] draws living costs.

## Insurance and payroll

Premiums bill nightly and settle at year end; payroll penalties accrue for late pay.

[[src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight]] bills and [[src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight]] settles indemnities. [[src/farmbench/engine/finance/payroll-night.ts#payrollPenaltyNight]] charges late payroll.

## Tax and obligations

Tax audits, lease rent, machinery leases, property tax, and upkeep reserves settle obligations.

[[src/farmbench/engine/finance/tax-audit-night.ts#taxAuditNight]] runs audits, and [[src/farmbench/engine/finance/obligations-night.ts#leaseRentNight]] and [[src/farmbench/engine/finance/obligations-night.ts#propertyTaxNight]] pay landlords and governments. [[src/farmbench/engine/finance/obligations-night.ts#machineryLeaseNight]] settles equipment leases from `lease_payment` items, and [[src/farmbench/engine/finance/obligations-night.ts#upkeepReserveNight]] funds maintenance.

## Transfers and compliance

Patronage, theft, grants, and CRP rental transfer value; inspections and notices enforce rules.

[[src/farmbench/engine/finance/transfers-night.ts#patronageNight]] and [[src/farmbench/engine/finance/transfers-night.ts#theftNight]] settle transfers; theft loss is multiplied by [[src/farmbench/engine/farm-security.ts#theftDeterrenceFactor]]. [[src/farmbench/engine/finance/transfers-night.ts#grantReceiptsNight]] books cost-share grant receipts from the approval receivable, and [[src/farmbench/engine/finance/transfers-night.ts#crpRentalNight]] pays CRP rental on day 200 with a breach fine on unenrollment. [[src/farmbench/engine/finance/compliance-night.ts#inspectionLotteryNight]] runs inspections and [[src/farmbench/engine/finance/compliance-night.ts#statusNoticesNight]] issues notices.

## Lending and covenants

Interest accrues, settlements sweep, and covenants can trigger failure finalization.

[[src/farmbench/engine/finance/lending-night.ts#interestAccrualNight]] accrues interest, [[src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight]] settles payments, and [[src/farmbench/engine/finance/lending-night.ts#covenantsNight]] checks lender terms.
