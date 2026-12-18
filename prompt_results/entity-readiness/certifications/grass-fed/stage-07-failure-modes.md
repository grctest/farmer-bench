# Stage 7 - Failure modes and recovery

**Verdict: Partially functional.** Most rejections are specific, non-destructive and carry an enabling path, and no caller can forge the premium. The exceptions are the zero-fee ledger crash (`GFA-01`, a harness fault rather than a domain rejection), the pasture-blind ineligibility gate (`GFA-05`), the double suspension/fine after in-day reinstatement (`GFA-07`), the farm-wide premium zeroing (`GFA-08`) and the silent non-payment at alternate milk outlets (folded into `GFA-12`). Duplicate enrolment and duplicate payment are guarded.

Coordinates: seed `grass-fed-audit-2026` (declared, no draw evaluated), ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks.

## Enumerated failure modes

| # | Mode | Trigger | Observed code / message | State effect | Recovery | Assessment |
|---|---|---|---|---|---|---|
| 1 | Ineligibility | no range housing, no forage harvest state, no forage stand | `FIELD_PRACTICE_INELIGIBLE` `{certificationId, reason: 'grass_fed requires recorded grazing or forage acreage'}` | none | satisfy the gate (`create_housing pasture` + `move_herd`, or a forage stand) | specific, non-destructive; the gate ignores `assign_pasture`/`rotate_pasture` (GFA-05) |
| 2 | Unknown program | bad id | `UNKNOWN_CERTIFICATION` `{certificationId}` | none | `get_certifications` lists ids | pass |
| 3 | Duplicate enrolment | same cert with derived status != expired | `ALREADY_ENROLLED` `{certificationId, applicationId}` | none | continue the existing application | pass, but no `enablingTool` (GFA-12) |
| 4 | Unreachable transition | `transition_years*365 > 365-day` and no `confirm` | `CONFIRM_REQUIRED` with `daysRemaining`, `feeCents`, reason | none | `confirm: true` or pick a reachable program | pass; never for `grass_fed` |
| 5 | Insufficient cash | cash < fee | `INSUFFICIENT_FUNDS` `{enablingTool: borrow_operating_line, requiredCents}` | none | borrow or reduce acres | pass |
| 6 | Invalid acres | <= 0 or > total field acres | `VALIDATION_ERROR` `{acres, totalAcres}` | none | pass valid acres | pass |
| 7 | Sub-cent fee | `acres < 0.0004167` | thrown `TypeError` -> `HARNESS_ERROR` | none committed, but a harness fault is recorded and the attempt is non-rankable | none in-run | **fail (GFA-01)** |
| 8 | Missed annual record | new calendar year with no record yet | no explicit code; premium withheld at sale with `CERTIFICATION_PREMIUM_WITHHELD` and `premiumWithheldReason`; Night audit may suspend and fine | suspension, violation, fine | file a corroborated record; `reinstate_certification` for a fee | recoverable but deadline is hidden (GFA-04) |
| 9 | Lapsed record at sale | records incomplete | premium 0; notice plus `recordsIncompleteApplicationIds`; 20%/day sale audit | possible suspension and fine | file records, reinstate | pass with GFA-07/GFA-08 caveats |
| 10 | Ineligible crop | e.g. corn sale under `grass_fed` | no premium, no error | none | none needed | pass (silent by design) |
| 11 | Ineligible outlet | milk at donation/salvage/insurance/collateral | no premium, **no withheld notice** (the program is filtered out before the reason is computed) | none | sell at `processor` | partial disclosure gap (GFA-12) |
| 12 | Caller-forged premium | price/premium/grade keys | keys rejected or echoed in `ignoredArgs`/`ignoredCallerArgs` | none | none | pass |
| 13 | Duplicate payment | repeated sale of the same lot/head | inventory/head removal and lot gates refuse or consume once | none | none | pass |
| 14 | Duplicate audit penalty | sale audit catches, then in-day reinstatement, then Night audit | second suspension + second 50,000-cent fine | two violations, two fines | none automatic | **fail (GFA-07)** |
| 15 | Cross-certification penalty | another active claim's records incomplete and its draw hits | `fraudCaught` zeroes every certification's premium on that sale | suspension of the caught claim | cure the other claim | **fail (GFA-08)** |
| 16 | Re-enrolment after expiry | impossible: `expiresAt` is never written | n/a | none | n/a | **fail (CER-07)** |

## Evidence matrix

| Claim | Authority | Evidence class | Result |
|---|---|---|---|
| Rejections are specific codes, not generic errors | handler return tables above | source-verified | pass (except GFA-01) |
| Rejections leave state unchanged | early returns before mutation; `preAuditState` rollbacks | source-verified | pass (except the recorded harness fault) |
| A rejected application posts nothing | stage 2 trace | source-verified | pass |
| Recovery paths exist for suspension | `reinstate_certification`; record filing | source-verified | pass |
| No caller-forged premium | price-key rejection/echo; state-derived rate | source-verified | pass |
| No duplicate enrolment | `ALREADY_ENROLLED` | source-verified | pass |
| No duplicate payment | lot/head removal; active-status filter | source-verified | pass |
| Each seeded penalty charges once | sale vs Night audit markers | source-verified | fail (GFA-07) |
| One claim's failure does not penalize another | `paidPct` computation | source-verified | fail (GFA-08) |
| Ineligibility gate matches grazing reality | `#certificationPracticeReady` | source-verified | fail (GFA-05) |

## Findings

- **GFA-01 (Critical)**, **GFA-05 (Medium)**, **GFA-07 (Medium)**, **GFA-08 (Medium)**, **GFA-12 (Low)** as above.
