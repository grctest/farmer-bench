# Stage 02 — Enrolment and eligibility

**Verdict: Fully functional (source-verified).** Enrolment is state-gated, charges the published fee once and posts nothing on rejection.

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `apply_certification` registered once in `certificationToolEntries` (order 75), phase `M/A/E`, provider-visible |
| Reachable | Pass | No `available`/`prerequisite`; in the default opening state (`baseAcres: corn 20 / soybean 16 / winter_wheat 4`) `certificationPracticeReady` is ready |
| Executed | Pass (source) | Handler reads aliases → catalog lookup → duplicate check → acres check → confirm check → practice check → funds check → ledger post → application persisted |
| Effective | Pass | `createCertificationApplication` sets `status:'certified'`, `certifiedAt = clock`, `acres`, `feeCents`, `recordCount:0`, `records:[]`; fee posts `marketing` debit / `cash` credit |
| Observable | Pass | `data` includes `applicationId`, `feeCents`, `transitionYears`, `daysRemaining`, `premiumPct`, `annualRecordRequirement`, `expectedRecords`; `get_certifications` mirrors the status |
| Settled | Pass | `postLedgerEntry` + `accountBalanceCents(ledger,'cash')`; fee is once-only because duplicate enrolment returns `ALREADY_ENROLLED` |
| Repeatable | Pass | Application persists across ticks/phases; a second active enrol is refused until the application expires (no expiry writer exists) |

## Enrolment trace

| Step | Code path | Result / failure |
|---|---|---|
| Unknown id | `definitionsFrom(context).find(id)` | `UNKNOWN_CERTIFICATION` |
| Prior active enrol | scan `state.extendedSystems.certifications.applications` for same `certificationId` and `certificationStatus !== 'expired'` | `ALREADY_ENROLLED` |
| Acres gate | `acresValue` default = sum of `field.acres`; must be `>0` and `<= totalAcres + 1e-9` | `VALIDATION_ERROR` |
| Unreachable transition | `certificationUnreachableThisRun` + `confirm !== true` | `CONFIRM_REQUIRED` (organic only; never for organic_transitional) |
| State practice gate | `certificationPracticeReady(definition, state)` | `FIELD_PRACTICE_INELIGIBLE` with `reason` |
| Cash gate | `state.finance.cashCents < application.feeCents` | `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line` and `requiredCents` |
| Commit | create application; post ledger; set `certifications.applications` | `OK` |

`certificationPracticeReady` for `category: 'organic'`: `coveredCrops = definition.crop_ids`; `hasCommodity` is true if any covered crop has `programs.baseAcres > 0`, or a field's `cropStand`/`fieldHistory` is a covered crop. Default opening state (corn/soybean/wheat baseAcres) passes; a farm with no covered crop is rejected with `certification requires acreage of an eligible crop`.

## Fee arithmetic

`feeCents = Math.round(definition.fee_cents_per_acre * acres)` = `Math.round(1500 * acres)`; rejected at `createCertificationApplication` if not safe-integer/non-negative. Default 40 opening acres ⇒ 60,000¢ ($600). A tiny declared acreage produces a correspondingly tiny eligibility cap in `resolveCertificationSale` (see stage 04), so under-declaring cannot buy full-rate premium.

## Rejection is non-destructive

Every failure branch returns the input `state` object unchanged (no ledger write, no application array write). The cash check reads `state.finance.cashCents` before any ledger mutation. Source-verified.

## Evidence matrix

| Concern | Tool / action | Schema | Predicate | Handler | Engine | Persisted | Observation | Symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Apply | `apply_certification` | `certification` / `certificationId` / `certification_id` / `program`, `acres`, `confirm`, `answers` (unused, OT-10) | phase `M/A/E` | `certificationToolEntries[0].tool.invoke` | `createCertificationApplication`, `certificationPracticeReady`, `certificationUnreachableThisRun` | `extendedSystems.certifications.applications[]`; `ledger`; `finance.cashCents` | `get_certifications`; `observation.sales.credentials.certifications` | `src/farmbench/tools/registry/certification.ts#certificationToolEntries`; `src/farmbench/engine/certifications.ts#createCertificationApplication` | source-verified |
| Duplicate guard | `apply_certification` | — | same `certificationId` and not `expired` | as above | `certificationStatus` | — | — | `certificationStatus` | source-verified |
| State gate | `apply_certification` | — | covered-crop acreage/cropStand/history | as above | `certificationPracticeReady` | — | — | `certificationPracticeReady` | source-verified |
| Fee posting | `apply_certification` | — | `cash >= fee` | as above | `postLedgerEntry` | `ledger.postings`; `finance.cashCents` | NAV `certificationNavCents` = +fee while certified | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `scoring.ts` | source-verified |

## Latent issues

- OT-10: the input schema advertises `answers` and `notes`, neither of which the handler reads; the description itself says enrolment is never gated on caller answers.
