# Conservation easement (land enterprise) - entity readiness audit

Fixed evidence setup: seed **42**, current ruleset (`realism_v1`), opening scenario **standard diversified farm**, horizon **365 days**. Runtime **not re-probed**; all claims are source-derived unless labelled.

## Overall verdict: **Partially functional**

- **Technical support: Partial.** The enterprise row, enrollment record, unique id, duplicate guard, acre-exclusion callers across planting/agronomy/zones/contracting/perennials, the one-time clawback and the Night sweep all exist. Three settlement defects remain: an enroll/terminate/re-enroll loop mints 80% of the annual payment per cycle, NAV counts the already-received payment a second time as a receivable, and the documented payment day is dead metadata because the payment is paid up front and prorated.
- **Economic result: Not evidenced.** The 6,500c/acre rate is provisional and no fixed-seed season was run.

## Index

| File | Stage |
| --- | --- |
| [stage-01-catalog-identity.md](./stage-01-catalog-identity.md) | 1 catalog identity |
| [stage-02-acres-removed.md](./stage-02-acres-removed.md) | 2 acres removed |
| [stage-03-enrollment.md](./stage-03-enrollment.md) | 3 enrollment |
| [stage-04-payment.md](./stage-04-payment.md) | 4 payment |
| [stage-05-exit-clawback.md](./stage-05-exit-clawback.md) | 5 exit and clawback |
| [findings-and-fixes.md](./findings-and-fixes.md) | Ranked findings with fixes and regression scenarios |
| [verification.md](./verification.md) | Evidence classes, queries, and what was not verified |

## Headline findings

| ID | Severity | Finding |
| --- | --- | --- |
| CE-01 | Critical | Enrolling, terminating and re-enrolling the same field in one day nets 80% of the annual payment per cycle and repeats without a once-per-year guard. |
| CE-02 | High | NAV adds `landEnterpriseReceivable` equal to the annual payment on top of the cash that was already received at enrollment, double counting the payment. |
| CE-03 | Medium | The payment is posted at enrollment, prorated by remaining days; `paymentDueDay` is stored but no Night pass ever pays it. |
| CE-04 | Medium | Enrollment does not refuse a field with a standing crop, so the easement payment can stack on the same acres' harvest. |
| CE-05 | Low | Economics not evidenced: provisional rate and no fixed-seed season. |

Counts: 1 Critical / 1 High / 2 Medium / 1 Low, all **source-verified** except CE-05's economic claim (**needs-runtime**).
