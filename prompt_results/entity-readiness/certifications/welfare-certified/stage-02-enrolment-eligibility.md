# Stage 2 - Enrolment and eligibility

**Question.** Does `apply_certification` gate welfare enrolment on herd welfare
status, charge the published fee, record dated status once, and post nothing on
a refusal?

**Verdict: PARTIAL.** The welfare gate is real and state-derived (the prior
`CER-11` concern is resolved in current source), the fee posts once and
refusals are non-destructive. But enrolled acreage is decoupled from the
livestock premium, and a near-zero acreage makes the fee round to zero and then
throws a raw `TypeError` out of the ledger.

## Evidence matrix

| Gate | What was checked | Evidence | Verdict |
|---|---|---|---|
| Exposed | `apply_certification` schema admits every handler argument and alias | source-verified (`certification.ts` L89-102; handler reads certification/certificationId/certification_id/program, acres, confirm; `answers` is audited `unsupported`, `notes` is a common migration key) | PASS |
| Reachable | On the canonical opening: herds exist, welfare standard met, cash >= fee, acres > 0 | source-verified + source-derived arithmetic (opening `H-001` welfare 80; fee 60,000c at 40 ac) | PASS |
| Executed | Handler validates definition, prior enrolment, acres, unreachability, practice, cash before any mutation | source-verified (`certification.ts` L112-197) | PASS |
| Effective | Welfare enrolment requires `state.livestock.length > 0` **and** `farmMeetsWelfareStandard(state)` | source-verified (`certifications.ts#certificationPracticeReady` L441-469) | PASS |
| Effective | Fee and premium share one economic basis | source-verified: fee is per enrolled acre (`createCertificationApplication` L852), premium for a livestock product is never acreage-prorated (`certificationPremiumPct` L324-331) | PARTIAL (`WEL-04`) |
| Non-destructive | Every refusal returns the input state; the ledger post happens only after all gates | source-verified (all refusal branches return `state`; post at L198) | PASS |
| Once | Duplicate application is refused `ALREADY_ENROLLED`; the fee is never charged twice | source-verified (L122-136) | PASS |
| Settled | `startedAt`, `certifiedAt` (transition 0), `acres`, `feeCents` persisted; `assertCertifications` validates shape | source-verified (`state/compliance-state.ts#CertificationApplicationState` L19; `invariants-extra.ts#assertCertifications` L899) | PASS |
| Repeatable | A suspended application cannot be re-applied; recovery is `reinstate_certification` or lapse | source-verified (derived status `suspended` is not `expired`) | PASS (recovery quality is stage 7) |

## Trace

| # | Public tool/action (schema) | Registration / availability | Handler | Engine mutation | Night / scheduler | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 2.1 | `apply_certification {certification:'welfare_certified'}` | order 75; `M/A/E`; always available | `registry/certification.ts` L103 | resolves definition from catalog + transitional; finds existing application for the same id whose derived status is not `expired` | none | on success appends one `CertificationApplicationState` to `extendedSystems.certifications.applications` | `get_certifications` lists it with status `certified`, daysRemaining 0, expectedRecords 1 | `postLedgerEntry(marketing debit, cash credit, fee)`; `finance.cashCents` re-derived from the ledger; NAV adds `+fee` while certified (`scoring.ts` L861-870) | `certification.ts` L153-250; `certifications.ts#createCertificationApplication` L852 | source-verified |
| 2.2 | same, duplicate call | same | same | `existing !== undefined` -> `ALREADY_ENROLLED {certificationId, applicationId}` | none | unchanged | data only | none | `certification.ts` L130-136 | source-verified |
| 2.3 | same, `acres` omitted | same | same | `acresValue = totalAcres` (40 on opening) -> fee 60,000c | none | as 2.1 | as 2.1 | 60,000c marketing/cash | `certification.ts` L137-152 | source-verified |
| 2.4 | same, `acres: 1` | same | same | fee 1,500c, application `acres: 1` | none | as 2.1 | as 2.1 | 1,500c marketing/cash | `certification.ts` L141; `certifications.ts` L861-866 | source-verified |
| 2.5 | same, `acres: 0.0001` | schema-valid (`number`, exclusiveMinimum 0, <= total) | same | `feeCents = round(1500 * 0.0001) = 0`; cash check passes (`cash < 0` false); `postLedgerEntry` throws `TypeError('ledger entry amount must be a positive safe integer')` | none | nothing persisted, but dispatcher classifies the throw as `HARNESS_ERROR` (`harness: true`) and records a harness fault | failed envelope with `harness: true` | none posted | `certifications.ts` L861-866; `ledger.ts#validatePostingEntries` L664-681; `tool-codes.ts#classifyToolError` L1017; `dispatcher.ts` L1555-1574 | source-verified |
| 2.6 | same, no livestock / herd below welfare floor | same | same | `certificationPracticeReady` returns `{ready:false, reason:'welfare_certified requires herds that meet the welfare standard'}` -> `FIELD_PRACTICE_INELIGIBLE` | none | unchanged | data only; no enabling tool | none | `certifications.ts` L458-470; `certification.ts` L180-187 | source-verified |
| 2.7 | same, `organic` without `confirm` | same | same | `certificationUnreachableThisRun` true -> `CONFIRM_REQUIRED` before practice/cash | none | unchanged | data only | none | `certification.ts` L159-179 | source-verified |
| 2.8 | same, cash < fee | same | same | `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line` | none | unchanged | data only | none | `certification.ts` L188-197 | source-verified |

## Opening-scenario arithmetic (source-derived, not run)

`buildStartingState` gives field `F-001` 40 acres and herd `H-001` (60 layers,
health 100, no care ledger, confinement defaults). `herdWelfare` scores:

- space `25` (60/1500 = 0.04 <= 0.6)
- housing `12` (confined default)
- facilities `10` (published confinement defaults are adequate)
- health `20`
- bedding `6` (litter species with no ledger)
- SCC `10` (not dairy)
- care `7` (no ledger)
- procedure points `0` (score 0.5, no records)
- total `80` -> band `good`, `meetsMinimumStandard: true`

So `farmMeetsWelfareStandard` is true at the opening and welfare enrolment is
reachable on day 1. The exact number is arithmetic over current source, not a
probe.

## Findings

- `WEL-03` (High): zero-fee acreage escapes validation and throws a ledger
  `TypeError`, classified as a harness error.
- `WEL-04` (Medium): the fee scales with enrolled acres while the livestock
  premium does not, so 1 acre buys the full 8%.
- `WEL-17` (Low): `FIELD_PRACTICE_INELIGIBLE` and `CONFIRM_REQUIRED` carry no
  `enablingTool` (accepted baseline debt).
- `CER-11` (prior, Medium) is **resolved in current source**: the welfare gate is
  implemented and state-derived. No runtime proof of the refusal was made.
