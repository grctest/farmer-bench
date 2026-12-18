# Stage 2 - Enrolment and eligibility

- Persona: seed `1`, ruleset `realism_v1`, `standard` canonical opening, horizon 365 days / 1,460 ticks.
- Runtime: **not re-probed**. Verdict: **Partial**.

## Question

Does `apply_certification` record `local_csa` status, gated by state (acres, crops, history, prior enrolment), charging the published fee once, and posting nothing on rejection?

## Evidence matrix

| # | Claim | Evidence class | Exact symbol | Result |
|---|---|---|---|---|
| 2.1 | `apply_certification` is registered once, phase `M/A/E`, domain `certification`, no availability predicate | source-verified | `src/farmbench/tools/registry/certification.ts#certificationToolEntries` (order 75) | holds |
| 2.2 | Unknown program ids are refused before any state change | source-verified | handler `UNKNOWN_CERTIFICATION` branch | holds |
| 2.3 | A second non-expired enrolment of the same program is refused | source-verified | handler `ALREADY_ENROLLED` branch over `certificationStatus(...) !== 'expired'` | holds (no re-charge) |
| 2.4 | Acres default to total field acres and are bounded to `(0, totalAcres]` | source-verified | handler `numberArg(input,'acres',totalAcres)` + `VALIDATION_ERROR` branch | holds, but acres are not tied to eligible-crop acres (LCSA-13) |
| 2.5 | Practice eligibility is state-derived, not caller answers: eligible crop acreage/stand/history, welfare, grazing or pollinator habitat | source-verified | `src/farmbench/engine/certifications.ts#certificationPracticeReady` | holds for `local_csa` via `baseAcres.corn = 20`; caller `answers` is never read |
| 2.6 | A multi-year transition needs explicit `confirm: true` and is disclosed as unable to pay in-run | source-verified | handler `CONFIRM_REQUIRED` branch; `certificationUnreachableThisRun` | holds (`local_csa` never hits it: 0 transition years) |
| 2.7 | The published fee is charged once: 800c × acres, debit `marketing`, credit `cash` | source-verified | handler `postLedgerEntry`; `createCertificationApplication` (`feeCents`) | holds (32,000c at 40 acres) |
| 2.8 | Insufficient cash is refused with `enablingTool: borrow_operating_line` | source-verified | handler `INSUFFICIENT_FUNDS` branch | holds |
| 2.9 | Dated status is recorded once (`startedAt`, precomputed `certifiedAt`, status `certified` for 0 transition) | source-verified | `createCertificationApplication`; `src/farmbench/engine/state/compliance-state.ts#CertificationApplicationState` | holds |
| 2.10 | Every rejection returns the original state (nothing posted, no notice) | source-verified | all early returns return `state` | holds |
| 2.11 | The persisted application passes the invariant hub | source-verified | `src/farmbench/engine/state/invariants-extra.ts#assertCertifications` | holds |

## Full trace

- **Public tool/action.** `apply_certification` → `certificationToolEntries[0].tool.invoke`.
- **Schema.** Closed hand-written object: `certification`, `certificationId`, `certification_id`, `program`, `acres` (`exclusiveMinimum: 0`), `confirm` (boolean), `answers` (object), `notes` (string); `additionalProperties: false`. `answers` is declared but classified `unsupported` in `src/farmbench/tools/input-schema-fallbacks.ts#AUDITED_TOOL_ARG_KEYS`, so dispatch rejects it (LCSA-11).
- **Registration and availability predicate.** `TOOL_REGISTRY` entry only; `availableToolsForState` has no `available`/`prerequisite` gate for the certification domain, so it is callable in `M/A/E` on the opening farm.
- **Handler.** `certification.ts` invoke: resolve id through `stringArgAny(certification, certificationId, certification_id, program)` → duplicate check → acres check → unreachable/confirm check → `certificationPracticeReady` → cash check → `postLedgerEntry`.
- **Engine mutation.** `createCertificationApplication` builds `{id: CERT-<year>-<day>-<n>, certificationId, status: 'certified' (0 transition), startedAt: clock, certifiedAt: clock, acres, feeCents, recordCount: 0, records: []}`; the handler appends it to `extendedSystems.certifications.applications` and recomputes `finance.cashCents = accountBalanceCents(ledger,'cash')`.
- **Scheduler/Night caller.** None for the tool itself. The certificate is later read by the Night audit (`src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`).
- **Persisted state and invariants.** `extendedSystems.certifications.applications[]` inside `FarmState`; `assertCertifications` requires non-empty unique ids, known status, finite positive acres, safe-integer fee/recordCount, and valid `startedAt` day/ticks. It does **not** validate `certifiedAt`, `suspendedUntil*`, or reconcile `recordCount` with `records`.
- **Observation/alert.** `salesView.credentials.certifications[]` and `get_certifications.certifications[]`; no enrolment alert.
- **Ledger/NAV settlement.** Ledger: `marketing` debit / `cash` credit. NAV: `src/farmbench/engine/scoring.ts#collectRawSums` adds `+feeCents` for the now-certified application, offsetting the cash paid in the holding basis (LCSA-04).

## Findings

- **LCSA-13 (Low).** Enrolment and record bookkeeping are not reconciled: `recordCount` is documented as "Compliance records filed for the current crop year" but is cumulative; the invariant checks neither audit stamps nor `recordCount === records.length`; `apply_certification` accepts any acreage up to total farm acres even when almost none grows a covered crop.
- **LCSA-11 (Low).** `answers` is advertised in the provider schema but rejected at dispatch, and `log_certification_record` requires evidence fields its schema does not mark required.
