# Stage 7 — Failure modes and recovery

## Scope

Enumerate ineligibility, a missed deadline, a lapsed record, an ineligible
crop/outlet, a caller-forged premium, and duplicate enrolment or payment;
verify each rejection is specific, non-destructive and recoverable without
minting cash.

## Stage verdict

**Partially functional** (source-verified). Rejections are specific and
non-destructive; three caveats: the withheld-premium notice names the wrong
tool (**CER-14**), there is no missed-deadline concept for records (**CER-07**),
and the processor-outlet gate is bypassed on direct/non-milk outlets
(**CER-13**).

## Failure matrix

| Case | Code | State change | Next tool | Evidence |
|---|---|---|---|---|
| Unknown certification id | `UNKNOWN_CERTIFICATION` | none | `get_certifications` | source-verified (`apply_certification`) |
| Duplicate enrolment (non-expired) | `ALREADY_ENROLLED` (+ existing `applicationId`) | none | `get_certifications` | source-verified |
| `acres` ≤ 0 or > total field acres | `VALIDATION_ERROR` (`acres`, `totalAcres`) | none | retry with valid acres | source-verified |
| No herd or any herd below the welfare standard | `FIELD_PRACTICE_INELIGIBLE` (`reason: 'welfare_certified requires herds that meet the welfare standard'`) | none | `get_certifications` card shows per-herd `meetsStandard`/`issues`; fix husbandry or herd | source-verified (`certificationPracticeReady`) |
| Insufficient cash for the fee | `INSUFFICIENT_FUNDS` (`enablingTool: 'borrow_operating_line'`) | none | `borrow_operating_line` | source-verified |
| Record with no field/herd/kind/day/year evidence | `VALIDATION_ERROR` (specific reason) | none | `log_certification_record` with real work | source-verified |
| Record with unknown field/herd | `VALIDATION_ERROR` (`must reference existing farm work`) | none | retry with real id | source-verified |
| Record whose day is in the future or has no matching completed work | `VALIDATION_ERROR` (`must reference completed field/herd work on or before the declared day`) | none | complete the work / `manage_livestock` procedure first | source-verified (`certificationEvidenceCorroborated`) |
| Record for an unknown application | `UNKNOWN_CERTIFICATION` | none | `get_certifications` | source-verified (`recordCertificationPractice` throws, handler catches) |
| **Missed record deadline** | no deadline exists; the consequence is premium-0 plus a possible audit | fee/inventory unchanged | notice says incomplete (wrong enabling tool, CER-14); `get_certifications.enablingTool` says `log_certification_record` | source-verified |
| Lapsed record at sale | `premiumPct: 0`, `premiumWithheldReason`; `CERTIFICATION_PREMIUM_WITHHELD` notice | no cash mint; sale proceeds at uncertified price | `log_certification_record` / `reinstate_certification` (issue **CER-14**) | source-verified |
| Ineligible crop (feed crop) | 0% premium, no error | none | n/a | source-verified (`certificationCoversCrop`) |
| Ineligible outlet (named milk alternate) | 0% premium (`processorOutlet: false`) | none | choose `outlet: 'processor'` | source-verified (`sellLivestockProduct`) |
| Non-processor outlet for eggs/wool/direct | **premium paid** (gate not enforced) | 8% paid | — | source-verified — **CER-13** |
| Caller-supplied premium/price | schema rejects unknown keys (`additionalProperties: false`); ignored price keys echoed | none | n/a | source-verified |
| Caller-forged record (no matching work) | `VALIDATION_ERROR` | none | complete work then retry | source-verified |
| Caller-forged acres (1 acre) | accepted → small fee, uncapped processor premium | fee posted | — | source-verified — **CER-02** |
| Duplicate payment of one sale | cannot replay: inventory lot is consumed; re-call returns `INSUFFICIENT_INVENTORY` | none | n/a | source-verified (`sellLivestockProduct` inventory loop; `remaining !== 0` guard) |
| Duplicate premium cap consumption | cumulative ledger `cert_premium_units:<id>:<year>` | only increments on a paying sale | n/a | source-verified |
| Audit caught fraud | suspension 365d, `certification_fraud` violation, 50,000c fine (cash then AP), premium 0 | intentional | `reinstate_certification` (fee) or wait for lapse | source-verified |
| Reinstate when not suspended | `VALIDATION_ERROR` (`status`, `reason: 'application is not suspended'`) | none | n/a | source-verified (`compliance.ts#reinstate_certification`) |
| Reinstate without cash | `INSUFFICIENT_FUNDS` (`enablingTool: 'borrow_operating_line'`) | none | borrow | source-verified |
| Reinstate unknown app | `NOT_FOUND` | none | `get_certifications` | source-verified |
| Suspension auto-lapse | `certificationStatus` returns `certified` once the suspension day passes | no fee | status already restored | source-verified |
| Missed audit draw with incomplete records | no suspension; the premium is still withheld and the skip marker is recorded (`cert_audit_skipped`) | none | `log_certification_record` | source-verified (`auditCertificationsNight`) |

## Recovery walkthrough

1. `get_observation` → `welfareCertification.herds[].meetsStandard`; if false,
   raise welfare (animal care / husbandry) and re-read.
2. `apply_certification` with `certification: 'welfare_certified'` (fee posts;
   reused `ALREADY_ENROLLED` protects against duplicates).
3. Complete a herd procedure (e.g. `manage_livestock action=tag_id`, or pen
   cleaning for housed species) then `log_certification_record` with that
   `herdId`, `day`, `yearIndex`, `kind`.
4. Sell livestock via `send_to_processing` (uncapped 8%) or `sell_product`
   (fixture-dependent cap, CER-02). If suspended, `reinstate_certification`
   pays the fee and restores certified status; file a record before the next
   audit draw.
