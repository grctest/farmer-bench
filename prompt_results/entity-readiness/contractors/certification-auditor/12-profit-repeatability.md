# Stage 12 - Profit and repeatability

Audit context: seed `farmbench-audit-certification-auditor-02`; ruleset
`realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks. No runtime
probe (not re-probed): no fixed-seed season was executed, so no profitability
claim is made from a run. The arithmetic below is source-derived from the
published constants and catalog prices, which can prove an impossibility or a
sign but cannot prove a run succeeds.

## Gate

Reconcile per-acre program cost plus audit risk against the certified premium
across a fixed-seed season for at least one short-transition and one
long-transition program. A second season must carry transition memory forward
for organic. Report technical support and economic viability separately; do not
infer value from a scripted reference or a single seed.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Short-transition program | `organic_transitional`: 0 y, 35 %, 9 %, 1,500 c/ac, 2 records/y (`src/farmbench/catalog/data/certifications/certifications.json:33-61`) | source-verified |
| Long-transition program | `organic`: 3 y, 25 %, 18 %, 3,000 c/ac, 1 record/y (`:4-32`); `certificationUnreachableThisRun` is true all year (`certifications.ts:186-192`) | source-verified |
| Fee is per acre, once | `Math.round(fee_cents_per_acre * acres)` (`certifications.ts:858-866`); posted once at enrollment (`registry/certification.ts:198-214`) | source-verified |
| Premium base for crops is sale units | `premium_pct * min(1, acres / saleUnits)` (`certifications.ts:327-331`) with `saleUnits` = quantity in bu/lb/t/kg | source-verified |
| Premium base for livestock products is not prorated | `saleUnits = undefined` for welfare/grass-fed (`:324-330`) | source-verified |
| Audit risk for a records-complete claim | Zero draws: `auditCertificationsNight` skips complete applications (`:772-775`) and `resolveCertificationSale` only audits incomplete ones (`:1154-1158`) | source-verified |
| Repeat season carries organic transition | `startedAt`/`certifiedAt` are persisted and `certificationOrdinal` is year-aware (`:62-64`, `:99-104`); a year-3 clock certifies the year-0 application | source-verified |
| Repeat cycle for the same program is blocked | No expiry/cancel; `ALREADY_ENROLLED` forever (`registry/certification.ts:122-136`) | source-verified (CERT-12) |

## Full trace

| Trace element | Value | Evidence class |
|---|---|---|
| Public tool/action | `apply_certification`, `log_certification_record`, sale tools | source-verified |
| Exact schema | acres (number > 0), confirm; no premium argument | source-verified |
| Registration / availability predicate | `M/A/E`; no predicates | source-verified |
| Handler | `certification.ts`; sale handlers | source-verified |
| Engine mutation | `createCertificationApplication`, `certificationPremiumPct`, `resolveCertificationSale`, `certificationStatus` | source-verified |
| Scheduler/Night caller | `auditCertificationsNight` (only incomplete claims) | source-verified |
| Persisted state and invariants | applications with `startedAt`, `certifiedAt`, `acres`, `feeCents`, `records[]` | source-verified |
| Observation / alert | `get_certifications` premium/days/records; sale proration basis | source-verified |
| Ledger / NAV settlement | Fee at enrollment; premium in sale revenue; NAV bucket | source-verified |
| Exact source symbols | `certifications.ts#certificationPremiumPct`, `#certificationUnreachableThisRun`, `#certificationStatus` | source-verified |
| Evidence class | source-verified arithmetic; no runtime-probed result | - |

## Source-derived arithmetic

All figures are cents unless marked; corn is 460 c/bu
(`src/farmbench/catalog/data/crops/corn.json:64-68`), cull cow 140,000 c/head
(`src/farmbench/catalog/data/products/livestock.json:147-155`).

| Program | Enrollment | One bulk sale | Same grain split into lots <= acres | Break-even |
|---|---|---|---|---|
| organic_transitional, 40 ac | fee 60,000 c ($600) | 6,000 bu corn: rate = 9 % x 40/6,000 = 0.06 %, premium 1,656 c ($16.56) | 150 sales of 40 bu: full 9 % each, total premium 248,400 c ($2,484) | full-rate break-even = 60,000/0.09 = 666,667 c revenue ($6,667, about 1,449 bu) |
| organic, 40 ac | fee 120,000 c ($1,200) | no premium: transition ends after 1,095 days, outside a 365-day run | same | cannot break even in-year; documented carryover-only |
| welfare_certified, 1 ac | fee 1,500 c ($15) | one cull cow 140,000 c: 8 % premium 11,200 c ($112) | not prorated at all | one head clears the fee ~7x |
| welfare_certified, 0.001 ac | fee 2 c | one cull cow: 11,200 c premium | not prorated | a few cents buys the full premium |

Below 0.00034 acres the fee rounds to 0 and the enrollment instead returns
`HARNESS_ERROR` (CERT-19), so the exploit's minimum working fee is 1-2 cents.

## Assessment

**Not verifiable at runtime; economic viability is not established and the
source arithmetic is lopsided.** For the short-transition crop program the
result depends entirely on sale granularity: a bulk sale earns 0.06 % and
loses most of the fee, while splitting the same grain into lots no larger than
the enrolled acreage earns the full 9 % and can clear the fee (CERT-11). For the
long-transition organic program the in-year result is a guaranteed loss inside
365 days (documented; CERT-06/prompt note). For livestock products the premium
is not prorated, so a token-acre or few-cent enrollment is strongly positive
(CERT-10). No fixed-seed 365-day run was executed, so none of these is a
measured season result; a second season would carry organic transition memory
forward, but the same program cannot be re-entered (CERT-12).
