# Insurance adjuster (`insurance_adjuster`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-18-insurance-adjuster.md`
Evidence base: **source-verified** only; no runtime probe, no test suite, no live provider. Declared evidence configuration: seed `20260101`, ruleset `realism_v1`, default opening farm, 365-day horizon. No fixed-seed run was executed, so run-outcome claims are "not re-probed".

## Overall verdict

**Partially functional (technical).** The claim relationship is real: crop policies, 72-hour notice, 7-day adjuster hold, document gates, year-end indemnity settlement, four appeal outcomes, prevented planting with cumulative caps, and non-crop enroll/renew/claim all exist and are wired. The main gaps are the indemnity calculation averaging over all planted acres (INS-01), denial/appeal timing (INS-02), two sales-closing calendars (INS-03), and total-loss settlement edge cases (INS-04/05).

**Economic result: not established.** Premium versus indemnity across a season was not measured; no run was performed.

Identity note: the prompt premise "there is no named adjuster person" is outdated. `src/farmbench/engine/insurance-engine.ts#INSURANCE_ADJUSTER_SERVICE` now carries `namedAdjuster: { name: 'Dale Ringwald', contact, serviceArea, responseBandDays }` and `get_insurance_status` publishes it (`src/farmbench/tools/registry/observe.ts:1253`). It is a static descriptor - no adjuster state, capacity or standing - and all behaviour is code-driven in `insurance-engine.ts`.

## Stage matrix

| # | Stage | Verdict | Key evidence |
|---|---|---|---|
| 1 | Identity, service ID, discovery | Partially functional | named adjuster constant exposed (`INSURANCE_ADJUSTER_SERVICE`); 9 insurance tools registered once, no placeholders |
| 2 | Does vs records | Functional | claim report mutates policy; settlement pays/denies from persisted policy (`insurance-night.ts#insuranceSettlementNight`) |
| 3 | Best time to engage | Functional | 72-hour notice (`CROP_CLAIM_NOTICE_DAYS`), deadlines from `RMA_DEADLINES` exposed in `get_insurance_status` |
| 4 | Worst time and deadlines | Partially functional | late notice recorded but denial only at settlement (INS-02); hold can pass day 365 (INS-05) |
| 5 | Booking, lead time, capacity | Functional | idempotent policy ids and claims; no invented capacity |
| 6 | Pricing and reputation | Partially functional | caller rates ignored; indemnity averages over uninsured acres (INS-01) |
| 7 | Service quality and gates | Functional | four appeal outcomes reachable; seven prevented-planting event ids gated on active events |
| 8 | Cancellation, penalties, failure | Functional | cancel blocked after a claim; specific codes; settlement denials recorded |
| 9 | Interactions | Functional | claim touches policy/loss/ledger only; shared lot-outlet gate used for inventory evidence |
| 10 | Settlement, ledger, NAV | Partially functional | indemnity/premium post once; total-loss edge case denies (INS-04) |
| 11 | Standing and reputation | Functional (neutral, documented) | `standingNeutral: true`; no cosmetic band invented (INS-07) |
| 12 | Profit and repeatability | Not established | no fixed-seed run |
| 13 | Invariants and durability | Functional | `invariants-insurance.ts#assertInsuranceState` covers claim clock, hold, settled cents |

## Findings summary

| ID | Severity | Title |
|---|---|---|
| INS-01 | High | Indemnity averages actual yield over all planted acres, insured or not |
| INS-02 | Medium | Denial is recorded only at day-365 settlement while the appeal window runs from the loss day |
| INS-03 | Medium | Enrollment gate (RMA day 74) is later than the coverage-voiding sales-closing filing (day 15) with no warning |
| INS-04 | Medium | A total loss with no stand and no harvest record is treated as "nothing planted" |
| INS-05 | Medium | The 7-day adjuster hold can expire after day 365, making late claims unsettleable |
| INS-06 | Low | Late-notice outcome is named two ways |
| INS-07 | Low | Standing is explicitly neutral; no claim outcome moves reputation |
| INS-08 | Low | The named adjuster is a static display descriptor |

Full detail: `findings-and-fixes.md`.

## Evidence legend

- **source-verified** - read from current source in this workspace.
- **committed-artifact** - a checked-in document or baseline, not current behaviour by itself.
- **runtime-probed** - an authorized dispatcher run; **none in this audit**.
- **historical** - an older report or prompt premise; used only as a pointer.

## Files

`README.md` (index), `stage-01-identity-discovery.md` ... `stage-13-invariants-durability.md`, `findings-and-fixes.md`, `verification.md`.
