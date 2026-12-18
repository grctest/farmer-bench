# Stage 7 - Failure modes and recovery

**Verdict: Partial.** Most refusals are specific, non-destructive and point at a real next action, and the suspension is recoverable in-season through a paid reinstatement. Two failures are not clean: a same-day reinstatement after a sale-caught audit is deterministically caught again at Night, and repeated record filing can overflow the invariant instead of being refused at the tool.

Worked example: seed `1`, `realism_v1`, `standard` opening, 365 days / 1,460 ticks. Fine 50,000 cents (`INSPECTION_FINE_CENTS.certification_fraud`); suspension default 365 days; reinstatement fee 1,000 cents/acre = 40,000 cents at 40 acres.

## Evidence matrix

| Failure | Path | Code / consequence | Non-destructive | Recovery | Evidence |
|---|---|---|---|---|---|
| No covered crop stand or history | `apply_certification` -> `certificationPracticeReady` | `FIELD_PRACTICE_INELIGIBLE` with engine reason; no mutation | Yes | Plant a covered crop (or have covered history) | source-verified (`certification.ts:180-187`; `certifications.ts:490-505`) |
| No low-drift ticket or habitat work | same | `FIELD_PRACTICE_INELIGIBLE` with reason; no mutation | Yes | Book a ticket-bearing spray or a habitat record (see PF-N5/PF-N6) | source-verified (`certifications.ts:506-515`) |
| Multi-year transition | `apply_certification` | `CONFIRM_REQUIRED`, no mutation without `confirm:true` | Yes | Not applicable to pollinator (0 years) | source-verified (`certification.ts:159-179`) |
| Duplicate enrolment | `apply_certification` | `ALREADY_ENROLLED` with existing id; no fee | Yes | Manage the existing claim | source-verified (`certification.ts:122-136`) |
| Insufficient cash | `apply_certification` | `INSUFFICIENT_FUNDS` + `enablingTool: borrow_operating_line`; no mutation | Yes | Borrow or sell | source-verified (`certification.ts:188-197`) |
| Unknown program | `apply_certification` | `UNKNOWN_CERTIFICATION` | Yes | Read `get_certifications` | source-verified (`certification.ts:112-121`) |
| Invalid acres | `apply_certification` | `VALIDATION_ERROR` with `acres`/`totalAcres` | Yes | Correct the value | source-verified (`certification.ts:141-152`) |
| Missing/lapsed record | Sale resolution | Premium 0, `premiumWithheldReason`, incomplete ids, `enablingTool: log_certification_record`, `CERTIFICATION_PREMIUM_WITHHELD` notice; sale still settles at base price | Yes | File a corroborated record | source-verified (`certifications.ts:1181-1204`; `markets-tool-sell-spot.ts:921-937`) |
| Audit caught | Night or sale audit | Suspension (365 d), 50,000 c fine (cash/AP), `certification_fraud` violation; NAV bucket flips to -fee | State-changing by design | `reinstate_certification` for 1,000 c/acre | source-verified (`certifications.ts:748-849,1154-1180,666-730`; `compliance.ts:1039-1189`) |
| Same-day reinstatement after sale-caught audit | Sale audit then Night audit | Second suspension + second 50,000 c fine: both audits use the identical seeded draw for the same app/day/year and share no once-key | No (double charge) | Avoid same-day reinstatement; none enforced | source-verified (`certifications.ts:630-649,776-782,1160-1165`) |
| Duplicate fee/payment | `apply_certification`, `reinstate_certification` | Second fee refused while active/not suspended; reinstatement requires suspended status | Yes | - | source-verified (`certification.ts:122-136`; `compliance.ts:1089-1104`) |
| Caller-forged premium | Sale tools | Price/certification args rejected or echoed; premium recomputed from state | Yes | - | source-verified (`markets-tool-sell-spot.ts:249-261`; `logistics.ts:2108-2113`) |
| Ineligible crop/outlet | Sale resolution | Silent 0 premium; no reason is published when `eligiblePremiumPct` is 0 | Yes but opaque | Read `get_certifications` crop list | source-verified (`certifications.ts:1100-1111,1182-1188`) |
| Excessive records | `log_certification_record` then Night close | Invariant `TypeError` (`records must be a bounded array`) -> harness fault | No (attempt fails) | None at the tool | source-verified (`certifications.ts:891-926`; `invariants-extra.ts:930-936`) |

## Trace

| Element | Value |
|---|---|
| Public tools/actions | `apply_certification`, `log_certification_record`, `reinstate_certification`, all sale tools. |
| Exact schema | As in stages 2-4; `reinstate_certification` uses the generated fallback (application id aliases from the common key set). |
| Registration / availability | No availability predicates; `reinstate_certification` is in the compliance domain at `M/A/E`. |
| Handler | `apply_certification.invoke`; `log_certification_record.invoke`; `reinstate_certification.invoke` (`compliance.ts:1048-1187`). |
| Engine mutation | Enrolment, record append, suspension, reinstatement, fine postings. |
| Scheduler / Night caller | `settlementSweepsNight` (`lending-night.ts:132-144`). |
| Persisted state | Application records/status/suspension, violations, `programsState.applications` markers, ledger. |
| Invariants | `assertCertifications`; ledger balance; compliance violation shapes. |
| Observation / alert | Reinstatement deadline; withheld notice; audit markers; `get_certifications` audit history. |
| Ledger / NAV | Fee and reinstatement debit `marketing`/`cash`; fine debits `fines` with cash/AP; NAV bucket sign. |
| Source symbols | `reinstateCertification`, `certificationReinstatementFeeCents`, `settleCertificationFraudFines`, `auditCertificationsNight`, `resolveCertificationSale`, `recordCertificationPractice`. |
| Evidence class | source-verified; committed test `tests/unit/fail-closed-evidence.test.ts:36-89` exercises suspension + reinstatement (committed-artifact); runtime behavior **not re-probed**. |

## Findings

- **PF-N15 (Medium)** - the sale audit and the Night audit can fine and suspend the same application twice on one day; after a same-day reinstatement the second catch is deterministic because both draws are the same function of seed, day, year and application id, and no shared once-key prevents it.
- **PF-N9 (Medium)** - the records overflow path fails at the invariant, not at the tool.
- **PF-N5 / PF-N6 (High / Medium)** - the "recoverable" practice paths are themselves weak evidence.
