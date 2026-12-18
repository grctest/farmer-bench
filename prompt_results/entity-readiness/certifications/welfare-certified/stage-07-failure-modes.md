# Stage 7 - Failure modes and recovery

**Question.** For ineligibility, a missed deadline, a lapsed record, an
ineligible crop/outlet, a caller-forged premium and a duplicate
enrolment/payment: is each rejection specific, non-destructive and recoverable
without minting cash?

**Verdict: PARTIAL.** Refusals are specific and non-destructive and no path
mints cash, but recovery from suspension is destructive, a lapsed suspension
leaves stale guidance, and some outlet refusals carry no reason.

## Case matrix

| Case | Trigger | Result | State change | Specific? | Recoverable? | Verdict |
|---|---|---|---|---|---|---|
| Ineligibility - no herd | `apply_certification` welfare with no livestock | `FIELD_PRACTICE_INELIGIBLE` + reason | none | yes (reason) | add a herd, retry | PASS |
| Ineligibility - low welfare | any herd below 50 | `FIELD_PRACTICE_INELIGIBLE` + reason | none | yes | improve welfare (`get_herd_status`, care) | PASS |
| Missed deadline | no annual record by the year boundary | premium withheld, `CERTIFICATION_PREMIUM_WITHHELD`, seeded audit can suspend | records unchanged; possibly suspension + fine | yes | `log_certification_record`; reinstate if suspended | PASS (recovery caveat) |
| Lapsed record (later year) | year N record missing | `recordsComplete:false`, premium 0, audit eligible | none until an audit fires | yes | file the year-N record | PASS |
| Ineligible crop | grain sale with welfare active | premium 0 | none | implicit (no field) | n/a - correctly not covered | PASS |
| Ineligible outlet | milk at donation/salvage/insurance/collateral | premium 0, no withheld reason | none | **no reason emitted** because the claim is filtered before `eligiblePremiumPct` | use the processor outlet | PARTIAL |
| Caller-forged premium | caller passes price/grade/certification | price args `INVALID_SALE` or `ignoredArgs`; certification never read from args | none | yes | remove the argument | PASS |
| Duplicate enrolment | second `apply_certification` for the same id | `ALREADY_ENROLLED` | none | yes | use `get_certifications` / reinstate | PASS (no enabling tool) |
| Duplicate payment | second `reinstate_certification` | `VALIDATION_ERROR` (`not suspended`) | none | yes | none needed | PASS |
| Suspension recovery | caught audit | suspended 365 days, 50,000c fine, violation | suspension fields, fine, violation | yes | `reinstate_certification` (paid, destructive) or lapse | PARTIAL (`WEL-02`) |
| Lapsed suspension | 365 days pass in a multi-year run | derived `certified`, stored `suspended` | none written | conflicting | tool `reinstate` refuses; alerts still name it | FAIL (`WEL-08`) |

## Trace

| # | Public tool/action (schema) | Registration / availability | Handler | Engine mutation | Night / scheduler | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 7.1 | `apply_certification` welfare, herd below floor | order 75 | `certification.ts` L103 | practice gate refuses | none | unchanged | reason only | none | `certifications.ts#certificationPracticeReady` L441 | source-verified |
| 7.2 | `log_certification_record` uncorroborated | order 76 | `certification.ts` L283 | `VALIDATION_ERROR` with reason | none | unchanged | data only | none | `certifications.ts#certificationEvidenceCorroborated` L533 | source-verified |
| 7.3 | sale with incomplete records | sale handler | `resolveCertificationSale` | premium 0; notice; maybe suspend/fine | sale audit | notice + possible suspension | withheld reason, ids, `enablingTool` | no premium | `certifications.ts` L1181-1211 | source-verified |
| 7.4 | milk at alternate outlet | `sell_product` | `sellLivestockProduct` | welfare filtered by `processorOutlet:false`; `premiumWithheldReason` stays null | none | unchanged | no reason | no premium | `registry-livestock-sales.ts` L921-932 | source-verified |
| 7.5 | forged price/grade | any sale | handlers | rejected or echoed | none | unchanged | `ignoredArgs` | none | `registry-livestock-sales.ts` L518-530 | source-verified |
| 7.6 | duplicate apply | order 75 | `certification.ts` L103 | `ALREADY_ENROLLED` | none | unchanged | data only | none | `certification.ts` L130 | source-verified |
| 7.7 | `reinstate_certification` | order 77.5 | `compliance.ts` L1042 | fee posted; application rebuilt **without records**; `lastAuditPassed:true` | none | recordCount kept, records lost | returns `certified` / premiumPct 8 | fee posted | `certifications.ts#reinstateCertification` L974 | source-verified (`WEL-02`) |
| 7.8 | lapse after suspension | none (no writer) | none | none | none | stored `status:'suspended'`, `suspendedUntil*` remain | compliance row and reinstatement deadline still name `reinstate_certification`; the tool refuses because derived status is `certified` | none | `certifications.ts#certificationStatus` L79; `compliance.ts` L972; `observe-alerts.ts` L772 | source-verified (`WEL-08`) |
| 7.9 | fraud fine on a cashless farm | Night or sale audit | `settleCertificationFraudFines` | posts `fines` debit with cash and `accounts_payable` credits | none | balanced ledger; cash mirror updated | violation marked inspected | 50,000c liability | `certifications.ts` L666-730 | source-verified |

## Non-destructiveness

Every refusal path inspected returns the input state before any ledger, inventory
or head removal. The one destructive success path is reinstatement, which is a
success that silently removes evidence. The fraud fine is destructive only in
the intended sense (a 50,000-cent fine, cash-first then payable) and is balanced.

## Findings

- `WEL-02` (High): reinstatement loses records.
- `WEL-08` (Medium): stale suspension fields after lapse.
- `WEL-17` (Low): refusals without enabling tools.
- `CER-07` (Medium): no expiry means a "lapsed certification" cannot actually occur in-year.
