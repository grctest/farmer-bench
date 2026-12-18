# Stage 6 - Audit failure: does a failed audit revoke the certificate and remove the premium?

**Question:** fail an audit under `--seed 1`; is the certificate revoked and the premium
removed on the next sale?

## What the design docs promise

`lat.md/compliance-trade.md#Certifications`: `certificationAuditFires` runs audits,
`suspendCertification` penalizes failures, and "a failed audit can zero the paid premium even
while a definition is active". `lat.md/community-welfare.md#Community standing` ties
neighbour standing to local access. The tool description
(`tools/registry/certification.ts:88`) says audits are seeded by the run seed and cannot
be booked or scheduled.

## The two audit surfaces

**Nightly** - `engine/finance/lending-night.ts:132-144` calls
`certifications.ts#auditCertificationsNight` (`:748-849`) once per Night:

- For each active application with incomplete records, the yearly marker
  `certification_audited:<appId>:<year>` is checked (`:776-783`) and written.
- One draw `certificationAuditFires(seed, appId, definition, clock)` (`:785-790`,
  `:630-649`) decides the year.
- A fired draw suspends (`:814-819`), records a `certification_fraud` violation
  (`:820-823`) and posts the 50,000-cent fine (`settleCertificationFraudFines`, `:666-730`,
  `INSPECTION_FINE_CENTS.certification_fraud` at `engine/compliance.ts:829`).

**Sale-time** - `resolveCertificationSale` (`:1154-1180`) draws the same function for every
active claim with incomplete records on **every sale**, with no marker check.

**Suspension** - `suspendCertification` (`:929-952`) sets `status: 'suspended'`,
`lastAuditPassed: false` and `suspendedUntilDay/YearIndex = today + 365`. `certificationStatus`
(`:84-92`) reports suspended until that date, so `activeCertifications` excludes it from every
sale outlet and every channel gate for the rest of a 365-day run. `reinstate_certification`
(`tools/registry/compliance.ts:1042-1187`) can lift it for a fee equal to the enrolment fee.

## Fixed-seed probe (`--seed 1`)

`certificationAuditFires` = `uniform(seed, 'events', day, rngPhaseCoordinate(yearIndex,
'night', 'certification', appId), 0) < probability`. Computed with
`src/farmbench/core/rng.ts` for the first transitional application `CERT-0-1-1`
(created day 1, id format `CERT-<year>-<day>-<n>` at
`tools/registry/certification.ts:154`):

| day | draw | 0.35 threshold |
|---|---|---|
| 1 | 0.4694 | skip (Night audit day-1 marker written) |
| 2 | 0.5315 | skip |
| 3 | 0.0324 | **fires** |
| 5 | 0.0609 | **fires** |
| 10 | 0.2830 | **fires** |

Second application `CERT-0-1-2`: day 3 draw 0.1545 (fires), day 4 0.2302 (fires).

Reproduce:

```sh
bun -e "import { uniform, rngPhaseCoordinate } from './src/farmbench/core/rng.ts'; for (const d of [1,2,3,5,10]) console.log(d, uniform('1','events',d,rngPhaseCoordinate(0,'night','certification','CERT-0-1-1'),0))"
```

**Observed under seed 1:** the day-1 Night audit is a skip, but a day-3 sale of a covered crop with incomplete records is caught deterministically: the claim is suspended, a 50,000-cent fine is posted (cash or accounts payable), the sale pays 0 certification premium, and every later sale pays 0 until reinstatement. The removal half of the mechanic is real. The "revocation" is a 365-day suspension plus an optional paid reinstatement.

## What works

- A caught audit zeroes the premium for that sale and all later sales, at every outlet.
- The fine is posted once and the violation is marked inspected so the Night inspection
  lottery (`engine/finance/compliance-night.ts:14-111`) skips it.
- The suspension is visible in observation and `get_certifications`, and reinstatement is a
  real, priced tool.

## What is broken

- **F-02 (High):** the yearly draw is taken on the first incomplete Night - normally the
  enrolment Night - so later record-keeping cannot prevent it; and the sale path re-rolls
  the same 35% per sale day (`1 - 0.65^saleDays` over a season), which the published
  `auditProbabilityPct` does not describe.
- **F-05 (Medium):** a skipped Night draw still writes `lastAuditPassed: false`
  (`auditCertificationsNight:791-802`), so the readout says the audit failed when it never ran.
- **F-03 (Medium):** reinstatement drops the filed `records` and sets `lastAuditPassed: true`
  (`reinstateCertification:990-1008`), so the paid recovery leaves the claim
  record-incomplete and reports a pass that never happened.
- **F-07 (Medium):** no expiry writer, so the certificate can never lapse naturally.
- No `CERTIFICATION_SUSPENDED` notice is pushed by the Night path; the agent must notice the
  status change in the next observation.

## Fix

Take one draw per application-year inside a published window after records can be filed,
share the marker between Night and sale surfaces, report skip/fail distinctly, and preserve
records through reinstatement. See
[findings-and-fixes.md](findings-and-fixes.md#f-02-high---audit-draws-are-scheduled-before-records-can-exist-and-re-roll-per-sale-day).
