# 09 — Risk, regulatory, and vehicle compliance

Priority: **medium**. The compliance core is broad; several everyday obligations are missing.

## Why this matters

FarmBench already has an impressive compliance surface: filing requirements, penalties, annual
audits, certifications, label checks, food-safety residue tests, labor filings, PPE, manure
management plans, waste duties, safety inspections, insurance, and programs
(`lat.md/compliance-trade.md`, `lat.md/environmental-systems.md`,
`lat.md/information-programs.md`, `lat.md/finance.md`). Vehicle-related physics such as GVW,
axle limits, and the CDL exemption are present in `lat.md/machinery-labor.md`.

The gaps are the **administrative obligations around vehicles, licenses, environmental permits,
and voluntary market claims**. These are the kind of tasks that are easy to defer and expensive
to miss, and they require reading rules, filing on time, and keeping evidence.

## Current coverage and where it stops

| Already implemented | Where | Missing around it |
|---|---|---|
| Tax filings, estimated tax, property tax | `lat.md/finance.md §Obligations, tax, and bankruptcy` | Sales tax, payroll tax deposits, IFTA, business licenses |
| Labor filings, guest-worker deadlines, PPE | `lat.md/compliance-trade.md §Employment compliance and PPE` | I-9/E-Verify, unemployment, wage-and-hour, workers' comp audit |
| CDL gate, GVW, axle limits, 150-air-mile exemption | `lat.md/machinery-labor.md §Machinery wear` | DOT inspections, hours of service, driver qualification, logbooks, load securement |
| Certifications and audits | `lat.md/compliance-trade.md §Certifications` | Organic transition, animal-welfare audit, retailer-specific schemes |
| Pesticide labels and safety certifications | `lat.md/compliance-trade.md`, `lat.md/environmental-systems.md §Worker safety` | Applicator license, continuing education, restricted-use records |
| Manure plan, construction review, waste duties | `lat.md/environmental-systems.md` | Air/stormwater permits, fuel storage, wetlands/endangered species |
| Insurance and programs | `lat.md/information-programs.md` | Policy review, coverage gaps, certificate of insurance requests |
| Contracts and negotiation | `lat.md/marketing-channels.md`, `lat.md/enterprise-economics.md` | Contract review, disputes, lien waivers, terms compliance |

## Gap inventory

### A. Commercial vehicle operations

- Driver qualification file: license, medical card, driving record, and annual review.
- DOT pre-trip/post-trip inspections and repair records.
- Hours-of-service and logbooks for a commercial driver.
- Vehicle registration, plates, and annual inspection.
- IFTA fuel tax reporting across jurisdictions.
- Overweight/oversize permits and escort requirements.
- Load securement and tarping.
- Trailer brakes, lights, tires, and coupling.
- Accident reporting and drug/alcohol testing program (where applicable).
- A vehicle failure that blocks harvest hauling and requires a rental or a contractor.

### B. Licenses and certifications

- Pesticide applicator license: initial exam, continuing education, and renewal.
- Restricted-use pesticide purchase and application records.
- Fertilizer certification or nutrient applicator license where required.
- Commercial driver's license and endorsements.
- Animal movement permits and brand inspection.
- Seed dealer, feed dealer, or grain dealer license.
- Food processing or retail license.
- Nursery dealer or plant protection certificate.
- Weighmaster or scale certification.
- Professional certifications for advisers (agronomist, nutritionist) if the farm uses one.

### C. Environmental permits and plans

- Air permit or notification for a large animal operation.
- Stormwater pollution prevention plan and permit coverage.
- Spill Prevention, Control, and Countermeasure (SPCC) plan for fuel storage.
- Aboveground/underground storage tank registration and inspection.
- Wetland and waters-of-the-US determinations; dredge/fill permits.
- Endangered species consultation and habitat buffers.
- Conservation compliance (highly erodible land and wetland).
- Groundwater use permit and well registration.
- Waste tire, used oil, and battery disposal.
- Open burning permits and restrictions.
- Noise, odor, and dust requirements.
- Environmental audit and corrective action.

### D. Organic and market-claim transition

- Organic transition: 36 months of documented practices before harvest of an organic crop.
- Buffer zones, split operations, and commingling prevention.
- Input verification: no prohibited substances, no GMO seed, and approved amendments.
- Organic system plan, records, and inspector visit.
- Non-GMO or identity-preserved program requirements.
- Animal welfare program: outdoor access, stocking, bedding, and transport.
- Pollinator-friendly, regenerative, or carbon-program claims and their verification.
- Retailer or buyer specification audits.
- A claim that cannot be substantiated is a compliance and reputation risk.

### E. Employment and business compliance

- I-9/E-Verify completion and retention.
- Unemployment insurance registration and reporting.
- Workers' compensation audit and experience modifier.
- Wage-and-hour: minimum wage, overtime, child labor (explicitly out of scope), and pay stubs.
- OSHA recordkeeping: injury log, posting, and reporting.
- Business entity annual report and registered agent.
- Sales tax permit and collection.
- Local business license and zoning.
- Contract review and lien waivers.
- Insurance certificate requests from buyers and landlords.

### F. Contract and legal review

- A lease clause that conflicts with a lender covenant.
- A buyer contract with a quality spec the farm cannot meet.
- A custom-work agreement with a liability or insurance gap.
- A seed or chemical warranty disclaimer.
- A right-to-farm or nuisance complaint.
- A boundary, drainage, or water-right dispute.
- A lien or a payment dispute.
- When to hire a lawyer vs. handle it internally.

## Proposed implementation

### State seams

```text
RegulatoryState                  // optional, could extend compliance state
  licenses: LicenseRecord[]      // bounded: kind, id, issuedDay, expiresDay, status
  permits: PermitRecord[]        // bounded: kind, agency, issuedDay, conditions
  vehicle: VehicleComplianceRecord[]
  audits: RegulatoryAudit[]
```

```text
VehicleComplianceRecord          // optional, per truck/trailer
  vinOrId, registrationDay, inspectionDay, insuranceDay
  driverId?, medicalCardDay?, hosLogs: HosLog[]
  defects: VehicleDefect[]
```

```text
MarketClaimState                // optional
  claims: ClaimRecord[]          // organic, non-GMO, welfare, regenerative, carbon
  transition: OrganicTransitionRecord?
  evidence: ClaimEvidence[]
```

Do not put licenses in the core worker or machine record unless every run needs them. Use an
optional seam and activate it by scenario/enterprise.

### Tick and Night hooks

- A `regulatory` pass checks expiration dates, filing deadlines, and permit conditions.
- Night: overdue penalties, inspection scheduling, and audit findings.
- New streams: `regulatory.inspection`, `regulatory.audit`, `regulatory.vehicle`.

### Tools

- `get_license_status` / `apply_license` / `renew_license`.
- `file_ifta` / `log_hours_of_service` / `inspect_vehicle` / `repair_vehicle_defect`.
- `get_permit_status` / `apply_permit` / `submit_permit_report`.
- `start_organic_transition` / `record_organic_practice` / `file_organic_system_plan`.
- `request_insurance_certificate`.
- `review_contract` / `seek_legal_review`.
- `respond_to_notice` — could reuse correspondence (doc 08) for the inbound notice.

### Integration points

- `COMPLIANCE_FILING_REQUIREMENTS`, `evaluateComplianceFiling`, `sweepComplianceFilings`,
  `compliancePenaltyCents`, and `auditComplianceFilings` are the existing filing engine. Add
  license/permit records as another requirement source rather than a new penalty system.
- Labor compliance: extend `LABOUR_FILING_REQUIREMENTS` with I-9, unemployment, and OSHA
  recordkeeping.
- Vehicle: `cdlGateForHaul`, `axleLimitLb`, and GVW checks already exist. Add inspection and
  hours-of-service gates before they force a different outcome.
- Manure/waste: construction review, MMP, and waste duties already exist. Add air/stormwater/
  SPCC as separate permit records with their own conditions.
- Organic: reuse `certificationStatus`, `recordCertificationPractice`, and
  `certificationAuditFires`; an organic transition is a certification with a longer clock and
  input restrictions.
- Contracts: reuse `negotiation` for terms and `reputation` for counterparties; add a legal
  review cost/quality gate.
- Insurance: reuse `createInsurancePolicy` and non-crop policy paths; a certificate request is a
  document, not a new policy.

### Catalog

- `LICENSES`: kind, issuing agency, exam, renewal interval, fee.
- `PERMITS`: kind, threshold, application, reporting, fee.
- `VEHICLE_RULES`: inspection interval, HOS limits, weight limits, load securement.
- `ORGANIC_RULES`: transition months, prohibited inputs, buffer, record requirements.
- `MARKET_CLAIMS`: claim, substantiation, audit frequency, premium.
- `LEGAL_REVIEW`: cost, turnaround, issue type.

Keep jurisdiction-specific rules data-driven and tagged provisional where they are simplified.

### Observation and alerts

- A license or permit expiring soon.
- A vehicle inspection overdue.
- A driver hours-of-service limit approaching.
- An organic transition milestone.
- A claim audit approaching.
- A contract clause that conflicts with a planned action.
- A notice requiring a response.

### Scoring and conduct

- Most of these are gates and costs, not daily score drivers. A missed license can block a sale,
  a haul, or an application.
- Organic transition is a multi-year investment; a run horizon of one year may only show the
  cost, so pair it with a multi-year scenario or a stewardship report.
- Conduct can report compliance rate, audit findings, and claim integrity.
- Exploit check: an agent should not be able to claim organic, non-GMO, or welfare status
  without the records and transition. A false claim should be detectable and penalized.

## Suggested first slice

1. One vehicle with registration, inspection, and a driver qualification file.
2. A DOT inspection and a defect repair.
3. One license (pesticide applicator) with an expiration and continuing education.
4. One permit (fuel storage/SPCC) with an inspection condition.
5. An organic transition record for one field, spanning multiple years in a scenario.

This adds concrete, realistic red tape without duplicating the existing filing engine.

## Acceptance criteria

- Existing filing, tax, and labor compliance behavior is unchanged when new records are absent.
- A license or permit expiry blocks the dependent action through an explicit result code.
- Vehicle inspection and HOS limits gate hauling deterministically.
- Organic transition records are monotonic and cannot be backdated.
- A false market claim is detectable from missing evidence.
- Invariants reject expired records used as valid, unknown license kinds, and negative fees.
- No free win from ignoring a license or permit; the consequence is visible in the report.

## References to reuse

- `lat.md/compliance-trade.md` — filings, certifications, records, employment.
- `lat.md/environmental-systems.md` — manure, waste, safety, storage.
- `lat.md/finance.md` — tax and obligations.
- `lat.md/machinery-labor.md` — vehicle weights, CDL, hauling.
- `lat.md/marketing-channels.md` — contracts and buyer requirements.
- `lat.md/information-programs.md` — insurance and programs.
- `lat.md/land-water.md` — water rights and land use.
