# Stage 8 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed year for `welfare_certified` through fees, compliance
work and the premium or payment received, repeat a second season to prove
status and records persist, and report technical support and economics
separately.

## Stage verdict

**Partially functional** (source-verified; arithmetic only). The technical loop
is complete and invariants hold; the economics are not demonstrated and contain
two exploitable asymmetries (**CER-02**, **CER-13**) and a repeatability
accounting mismatch (**CER-03**).

## Evidence matrix

| Claim | Evidence | Anchor |
|---|---|---|
| Enrolment fee = 1,500c × enrolled acres; default acres = total field acres (40 on the opening farm) = 60,000c | source-verified | `certification.ts#apply_certification`; `certifications.ts#createCertificationApplication`; `scenario.ts` (F-001 40 acres) |
| Evidence work costs a routine procedure (`tag_id` 600c; `pen_cleaning` 1,200c) | source-verified | `routine-husbandry.ts#ROUTINE_PROCEDURES` |
| 8% welfare premium on covered product settlement | source-verified | `resolveCertificationSale`, `sellLivestockProduct`, `send_to_processing` |
| Break-even certified revenue for the 40-acre fee = 60,000 / 0.08 = 750,000c | source-verified arithmetic | derived |
| Opening flock (60 layers) cull at 150c/head = 9,000c; 8% = 720c — well below the 60,000c fee | source-verified arithmetic | `products/livestock.json` (spent-hens 150c/head); `scenario.ts` (H-001 60 head) |
| Milk premium through `sell_product` is capped at 40 acres × 200 = 8,000 lb/yr; at 19c/lb the cap pays ≤ 12,160c (8% × 152,000c) | source-verified arithmetic | `CERTIFICATION_PREMIUM_ELIGIBLE_UNITS_PER_ACRE`, `livestock.json` (milk 19c/lb), `sellLivestockProduct` (`saleUnits: quantity`) — **CER-02** |
| Processor deliveries pass no `saleUnits`, so the 8% is uncapped | source-verified | `markets.ts#send_to_processing` |
| Enrolling 1 acre costs 1,500c yet still receives the uncapped processor premium | source-verified | `apply_certification` acres validation — **CER-02** |
| Refunds / clawbacks: none; the fee is expensed to marketing once and never returned; suspension has no automatic refund | source-verified | `apply_certification`, `suspendCertification` |
| Fee + fine post balanced ledger entries; cash mirror reconciled | source-verified | `postLedgerEntry`, `settleCertificationFraudFines`, `assertStateInvariants` (`accountBalanceCents(...) !== finance.cashCents` fails) |
| `assertCertifications` runs at every phase boundary and on snapshots | source-verified | `invariants.ts` (`assertCertifications` row), `tick.ts`, `dispatcher.ts`, `persistence/*` |
| Certification records/status persist in `extendedSystems.certifications` across ticks | source-verified | immutable `FarmState`, snapshot assertions |
| Termination: `certificationStatus` lapses a suspension after 365 days; no expiry otherwise | source-verified | `certificationStatus`, `suspendCertification` |
| `certificationExpectedRecords` vs `certificationRecordsComplete` mismatch at the crop-year boundary breaks the second season's accounting | source-verified | **CER-03** |
| No `expiresAt` writer means the program never renews/expires | source-verified | **CER-11** |
| Fixed-seed 365-day run | **not executed** | no runtime probe authorized |

## Economics (source-derived, not runtime-probed)

- **Fixed costs**: fee 60,000c (40 acres), evidence work 600–1,200c per
  procedure, optional reinstatement fee 60,000c if a failed audit suspends the
  claim.
- **Variable upside**: 8% of covered livestock product revenue.
  - 60-head layer cull: 9,000c → 720c premium (negative carry on the fee).
  - To recover the 60,000c fee requires 750,000c of certified sales; a 40-acre
    dairy would exceed the `sell_product` cap (8,000 lb ⇒ ≤12,160c premium), so
    only the processor queue is meaningfully profitable.
  - With a 1-acre enrolment (1,500c fee) the processor path is almost pure
    margin — the open CER-02 asymmetry.
- **Risk**: an incomplete-records sale with a firing audit draw (20% per
  application-year) suspends for 365 days and fines 50,000c — more than the
  entire fee — so the record duty is materially consequential.
- **Verdict**: technical support is verified; economic viability is **not
  established** and is sensitive to the open CER-02/CER-13 issues. No general
  reference profitability is claimed for this entity.

## Repeatability (second season)

- Status, records and audit markers persist (immutable state, snapshot
  assertions). A second season needs a new record in the new `yearIndex`
  (`certificationRecordsComplete` loops calendar buckets), and the audit key is
  `certification_audited:<id>:<year>` so it re-draws annually.
- The second season is reachable, but the observation overstates
  `expectedRecords` (**CER-03**) and there is no renewal/expiry (**CER-11**), so
  the "repeat cycle" is a status-preserving renewal with no re-attestation gate.
- A lapsed suspension returns to `certified` with no fee, but leaves a stale
  reinstatement deadline (**CER-16**).
