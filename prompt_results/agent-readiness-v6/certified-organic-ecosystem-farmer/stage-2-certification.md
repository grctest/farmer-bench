# Stage 2 - Certification

**Verdict: Partially functional.**
`apply_certification` is exposed and state-gated, the transition arithmetic and unreachable flag are correct, and suspension/reinstatement are real. The premium economics are broken by unit-mismatched proration, the audit probability is drawn per day, and the organic (3-year) program can never certify in a 365-day run.

## Evidence matrix

| Item | Public tool / action + schema | Registration / availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state + invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Application | `apply_certification` - `acres, answers, certification, certification_id, confirm, notes, program` | `certificationToolEntries` order 75, phase `M/A/E` | `certification.ts:83-252` | `createCertificationApplication` | none | `extendedSystems.certifications.applications[]`; validated by `assertCertifications` (`invariants.ts:209`) | result returns `transitionYears`, `daysRemaining`, `premiumPct`, `annualRecordRequirement`, `expectedRecords` | fee: debit `marketing`, credit `cash` (`postLedgerEntry`) | `apply_certification` | source-verified |
| Practice gate | same | same | `certificationPracticeReady` | reads base acres / stands / field history; welfare needs herds + welfare standard; grass-fed needs grazing/forage; pollinator needs habitat crop plus low-drift ticket or habitat work | n/a | n/a | not ready -> `FIELD_PRACTICE_INELIGIBLE` with reason | none | `certifications.ts:441` | source-verified |
| Transition | - | - | `certificationDaysRemaining`, `certificationUnreachableThisRun` | `certifiedAt = startedAt + transition_years*365` | n/a | `certifiedAt`, `expiresAt?` | `premiumCarryoverOnly: true` when `transition_years*365 > 365 - clock.day` | no premium until certified (`activeCertifications`) | `certifications.ts:143-192` | source-verified |
| Audit | seeded, not a tool | - | `auditCertificationsNight` | suspends and records a `certification_fraud` violation; posts the fraud fine | `settlementSweepsNight` (`lending-night.ts:132-144`), once per application-year marker `certification_audited:<id>:<year>` | `lastAuditYearIndex`, `lastAuditPassed`, `suspendedUntilYearIndex/Day` | `get_certifications.lastAuditSkipped` | `settleCertificationFraudFines` -> debit `fines`, credit `cash`/`accounts_payable` | `certifications.ts:748-849` | source-verified |
| Sale audit | inside every sale | - | `resolveCertificationSale` | may suspend and fine during a sale | none (no yearly marker) | as above | sale data `certificationFraudCaught`, `premiumWithheldReason`, `recordsIncompleteApplicationIds`, `suspendedApplicationIds` | same fine path | `certifications.ts:1039-1223` | source-verified |
| Compile packet | `compile_audit_packet` - `enforceInspection` default true | `labor.ts:1866`, order 49.8 | `applyCertificationInspection` | may suspend | none | as above | `auditDrawFiredApplicationIds` / `auditDrawMissedApplicationIds` | no direct fine posting | `labour-management.ts:442` | source-verified |
| Premium | inside sales | - | `certificationPremiumPct` | `premium_pct * min(1, application.acres / saleUnits)` | - | - | reported as `certificationPremiumPct` | multiplies sale price | `certifications.ts:324-331` | source-verified |
| Records | `log_certification_record` - `application_id, day, field_id, herd_id, id, kind, recordKind, record_kind, year_index` | order 76 | `certification.ts:258-388` | `recordCertificationPractice` after `certificationEvidenceCorroborated` | none | `records[]`, `recordCount`; invariant caps records at 2,000 | `recordsComplete` | none | `log_certification_record` | source-verified |
| Suspension | via audit / `compile_audit_packet` | - | `suspendCertification` (365 days default) | status `suspended` | - | bounded by `suspendedUntil*` | `certificationDaysUntilReinstatement` | - | `certifications.ts:929-952` | source-verified |
| Reinstatement | `reinstate_certification` - `applicationId/application_id/id` | `complianceToolEntries` order 77.5, phase `M/A/E` | `compliance.ts:1042-1188` | `reinstateCertification` after fee check | none | drops `suspendedUntil*`, sets `lastAuditPassed: true` | result `status`, `daysUntilReinstatement`, `premiumPct` | fee: debit `marketing`, credit `cash` via `certificationReinstatementFeeCents` | `certifications.ts:955-1015` | source-verified |

## Transition arithmetic (source-verified)

- `organic` catalog row: `transition_years: 3`, `premium_pct: 18`, `audit_probability_pct: 25`, `fee_cents_per_acre: 3000`, `annual_record_requirement: 1`.
- On day 1 with `clock.day = 1`: `certificationUnreachableThisRun` is `3*365 > 365-1 = 364` -> `true`. `createCertificationApplication` sets `certifiedAt = day 1 + 1,095 = year 3 day 1`. `activeCertifications` requires status `certified`; `certificationStatus` stays `applying` until ordinal >= start+1095. A 365-day run ends at ordinal 365, so **the organic premium is unreachable inside 365 days for any enrollment day**. `apply_certification` returns `CONFIRM_REQUIRED` unless `confirm:true`, and the catalog description says the 18% is carryover-only. This is the prior F09-01 limitation, still open by design (Medium).
- `organic_transitional`: `transition_years: 0` -> status `certified` immediately (`certifiedAt = startedAt`); `premium_pct: 9`, `annual_record_requirement: 2`, fee 1,500 c/ac, audit 35%.

## Premium arithmetic (source-verified)

`certificationPremiumPct` (`certifications.ts:324-331`):

```
saleUnits = isLivestockProductCertification(definition) ? undefined : options.saleUnits
rate = (saleUnits === undefined || saleUnits <= 0)
  ? definition.premium_pct
  : definition.premium_pct * Math.min(1, application.acres / saleUnits)
```

Every crop sale path passes `saleUnits: quantity` in the lot's unit (bushels for grain, lb/kg for produce/forage, bunches for flowers). `application.acres` is acres (`apply_certification` caps it at total field acres; the opening farm has 40).

- 40 enrolled acres, one 8,000-bu corn sale: `9% × 40/8000 = 0.045%`.
- The same harvest split into 200 sales of 40 bu: `9% × min(1, 40/40) = 9%` on every sale. There is no cumulative sold-unit or cumulative premium cap in the function or in the persisted application.
- Livestock-product claims are exempt from proration, so the welfare 8% pays in full while the transitional organic 9% is diluted.

The proration basis string (`prorationBasis`) honestly prints `premium_pct * min(1, X enrolled acres / Y sale units)`, so the engine knows the units differ; the economics are nevertheless inconsistent between one large sale and many small ones.

## Audit probability (source-verified)

`certificationAuditFires(seed, applicationId, definition, clock)` draws one uniform per day (the day is part of the coordinate) and compares it with `audit_probability_pct/100`. `seededAuditSchedule` in `certification.ts:42-74` enumerates days 1..365 and publishes every firing day - about 35% of days for transitional, 25% for organic. So:

- the advertised 35% is a *daily* probability, not the annual chance (annual chance ~ `1 - 0.65^365` ≈ certain);
- `auditCertificationsNight` runs at most once per application-year (marker `certification_audited:<id>:<year>`), so the Night audit sees 35%;
- `resolveCertificationSale` has no yearly marker: an incomplete claim is re-rolled on every sale day and is nearly certain to be caught over a selling season, or can be dodged by selling only on non-firing days because `get_certifications.auditSchedule.days` publishes them.

## Suspension and recovery (source-verified)

- A failed audit suspends for 365 days (`suspendCertification` default), records a `certification_fraud` violation, and charges `INSPECTION_FINE_CENTS.certification_fraud` immediately (`settleCertificationFraudFines`).
- `certificationStatus` is clock-derived, so a suspension can lapse without a tool call; `certificationDaysUntilReinstatement` and `certificationReinstatementFeeCents` are published helpers, and the registered `reinstate_certification` tool (`compliance.ts:1042`, order 77.5) charges the full original fee and restores the certified status immediately.
- `settleCertificationFraudFines` marks the first `caughtCount` *uninspected* `certification_fraud` violations as inspected; with an older uninspected one, the new violation stays open to the Night inspection lottery, which can fine it again with a 1.25x repeat multiplier (Medium/Low).

## Verdict rationale

- Exposed: yes (`apply_certification`, `log_certification_record`, `get_certifications` each registered once).
- Reachable: yes for transitional/welfare/grass-fed/local/pollinator subject to practice evidence; organic is reachable to enroll but never to certify.
- Executed: yes (handler mutates `extendedSystems.certifications`, fee posts).
- Effective: partially - premium is paid with complete records, but its size is wrong for realistic sale volumes.
- Observable/recoverable: yes for transition/records/audit history; the paid reinstatement has no public caller.
- Settled/durable: fee and fines post through the ledger; application state is invariant-checked.
- Repeatable/economical: not established; see Stage 7.
