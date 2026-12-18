# Stage 6 - Action

**Verdict:** WORKS-WITH-GAPS

**Question:** can the agent take the enabling action before the deadline and
settle it in state?

## What works

For most named families the hint names a registered mutation that really settles:

| Deadline family | Enabling tool | Mutation |
|---|---|---|
| contract delivery | `schedule_delivery` | books a delivery slot |
| specialty delivery | `settle_specialty_contract` | settles the contract |
| option expiry | `settle_option` | closes the position |
| futures expiry | `close_position` | closes the position |
| RMA sales closing (global) | `enroll_insurance` | enrolls/renews, refused after the closing day (`registry/insurance.ts:329`) |
| RMA acreage report (global) | `file_acreage_report` | records the filing |
| RMA Dec 10 | `report_crop_loss` | files the claim notice, gated by documents (`registry/insurance.ts:601-617`) |
| lease notice | `give_lease_notice` | writes the renewal-authoritative marker (`registry/leases.ts:1979-1990`) |
| non-crop renewal | `enroll_non_crop_policy` | renews/re-enrolls |
| compliance filings | `file_report` | records the filed day (`registry/compliance.ts:551-628`) |
| labour filings | `file_labour_compliance` | files |
| payroll | `pay_payroll` | pays wages once |
| estimated tax / tax return | `pay_estimated_tax` / `file_tax_return` | pays/files (`registry/finance-tax.ts:47`, `160`) |
| generator refuel | `refuel_generator` | refuels |
| land auction | `bid_on_land_auction` | bids |
| machine service | `schedule_maintenance` | schedules |
| ecosystem end | `settle_ecosystem_credits` | settles |
| organic transition | `log_certification_record` | files a record |
| FSA election | `apply_grant` | applies |
| CRP rental | `enroll_crp` | enrolls |

Phase gating is compatible with the 60-day lead: `give_lease_notice` and
`report_crop_loss` are `M/A/E` (`registry/leases.ts:1964`,
`registry/insurance.ts:418`), so even if the date lands on a night tick the agent
has weeks of daytime rounds to act.

## What is broken or missing

- **`insurance:rma:premium_due`, per-policy insurance dates, and certification
  expiry have no tool at all** (see stage 4, defects 2 and 8). The premium is
  auto-billed by `insuranceBillingNight`; certification cannot be renewed before
  expiry because `apply_certification` refuses an existing non-expired
  application (`registry/certification.ts:122-136`).
- **The lease-notice hint is the wrong tool for auto-renewal.** `file_report`
  satisfies the compliance row but does not write the marker that
  `renewLeasesOnNoticeDay` reads (`lease-engine.ts:1598-1648`); `give_lease_notice`
  does not satisfy the compliance row (`compliance.ts:201-267`). The agent must
  discover that it needs both, and nothing tells it.
- **Several hints are read-only where a mutation exists.** Lease renewal ->
  `get_lease_status`; negotiation expiry -> `get_negotiation_status` (real verbs
  `make_negotiation_offer`, `settle_negotiated_sale`, `withdraw_negotiation` exist
  in `registry/advanced-systems.ts`); non-emergency term-loan due ->
  `get_upcoming_obligations` while `repay_term_loan` exists
  (`registry/finance.ts:636`); lender line/covenant -> `get_lender_status`; FSA
  payment -> `get_fsa_payment`; safety -> `get_safety_status`; power outage ->
  `get_power_status`. A read is a legitimate first step, but for a *deadline* row
  the enabling hint should name the settling verb (or both).
- **The lease-rent row points at `get_upcoming_obligations`, which is not where
  rent is paid.** Rent settles automatically in
  `obligations-night.ts#leaseRentNight` (393-501) on days 1/215; the tool is a
  read. No tool pays lease rent or clears the uncovered remainder booked to
  `accounts_payable` by `postUncoveredObligation` (342-389).
- **No shortfall guard on some auto-billed payables.** `machineryLeaseNight`
  posts the full lease to cash unconditionally (`obligations-night.ts:521-537`),
  and `insuranceBillingNight` does the same for the premium share
  (`insurance-night.ts:87-108`), unlike lease rent/property tax which seed a
  `paymentFailureCandidate` (`obligations-night.ts:426-436`, 629-640).
- **The Dec 10 hint assumes a policy.** `report_crop_loss` returns
  `UNKNOWN_POLICY` without one (`registry/insurance.ts:428-433`), yet the Dec 10
  row is emitted even on a run with no insurance (`observe-views.ts:5130-5147`).

## Fix

- Give every published date either a settling tool or an explicit
  `autoSettled`/`noActionAvailable` reason with the settlement owner.
- Add a premium-payment action (or pre-funding) and a certification renewal path
  that works before expiry.
- Make `give_lease_notice` write the compliance marker as well, or redirect the
  compliance row to it.
- Replace read-only hints with the settling verb on renewal, negotiation, term
  loans and lender rows.
- Seed a payment-failure candidate or an accounts-payable shortfall for
  machinery-lease and insurance billing instead of an unconditional cash credit.

## Evidence chain

`namedDeadlines` (`observe-alerts.ts:590`) -> deadline `enablingTool`
(validated at 596-624) -> `validateRegisteredToolReference`
(`src/farmbench/engine/enabling-tool-integrity.ts`) -> registry admission
(`registry.ts:1054`) -> `invokeTool` (`dispatcher.ts:944`).
