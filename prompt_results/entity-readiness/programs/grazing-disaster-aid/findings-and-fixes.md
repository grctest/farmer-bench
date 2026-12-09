# Findings and fixes - `grazing_disaster`

No runtime probe. All findings source-verified.

## GR-01 (High -> High) - Recovery cap and dedupe bypassed with a different `fieldId`

- **Severity**: High
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/disaster-aid.ts#disasterRecoveryKey` (`:156-162`), `src/farmbench/tools/registry/disaster-aid.ts#disasterAidDedupeKey` (`:71-78`), used at `engine/disaster-aid.ts:457-461` and `tools/registry/disaster-aid.ts:278-284`
- **Why it matters**: the recovery bucket is keyed by the caller-chosen `fieldId` (or `farm`). Claiming the same event once with `fieldId=F` and once without yields two buckets, each starting at `priorRecoveryCents = 0`, so the shared cap (`acres × 12,000`) can be recovered twice. The dedupe key also includes `fieldId`, so the second claim is not `ALREADY_FILED`. GD-04 (double recovery) is therefore only partially closed.
- **Correction**: the original placed `disasterAidDedupeKey` at engine `disaster-aid.ts:70-78` and the bucket write at `:278-285`; both are in `src/farmbench/tools/registry/disaster-aid.ts` (`:71-78`, `:278-284`). Scope is also incomplete: `get_disaster_aid_status` reports `priorRecoveryCents` from the farm-level bucket only (`engine/disaster-aid.ts:289-294`), so a field-keyed claim is invisible in status. The same defect affects the feed report (canonical FD-01) because the code path is shared.
- **Exact fix**: key recovery and dedupe on event/year only (single farm-level bucket), or make the cap check take the maximum of the farm bucket and any field bucket and write both on payment.
- **Improved fix**: keying on event/year is right; also pass `undefined` to `insuredRecoveryCentsForEvent` once the cap is farm-level (`engine/disaster-aid.ts:181` filters policies by field), and apply the same key change at the second writer `tools/registry/programs.ts:353-363`.
- **Regression scenarios**:
  - Positive: grazing claim on E/F then feed claim on E (no field) -> `CLAIM_DENIED` at the cap.
  - Negative: claim on E in a new year -> `OK`.

## GR-02 - Pasture evidence is a caller-supplied document string

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `disaster-aid.ts:45-50`, `:217-221`; `src/farmbench/tools/registry/logistics.ts:2127-2176`
- **Why it matters**: `pasture_records` is validated only against a fixed id list and stored verbatim in `AidFiling.documents`; nothing checks that pasture exists on the claimed field or that a pasture record was actually filed. A hand-built document id self-attests the pasture side of the loss, contrary to the prompt's "pasture and acreage records come from state".
- **Re-verified**: `DISASTER_AID_DOCUMENT_IDS` (`engine/disaster-aid.ts:46-50`), `aidRequiredDocuments` (`:217-221`), filing validation (`logistics.ts:2143-2176`), filing record (`engine/disaster-aid.ts:88-108`) (source-verified).
- **Exact fix**: derive pasture evidence from persisted forage/pasture state (e.g. `state.extendedSystems.forage.fields` or `field.pastureAcres` on the claimed field) in `file_disaster_aid_documents` and reject `pasture_records` when no matching state record exists.
- **Fix note**: the forage seam exists (`engine/forage.ts:261-301`, `ForageFieldRecord` `:207-218`), but its field records only appear after a cut, so `field.pastureAcres` is the more reliable primary check; treat a forage record as supporting evidence.
- **Regression scenarios**:
  - Positive: field with recorded pasture -> filing accepted.
  - Negative: field with no pasture record -> `UNVERIFIED_PASTURE` (new specific code).

## GR-03 - Any listed event qualifies; no forage-loss measure

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `disaster-aid.ts#FORAGE_DISASTER_EVENTS` (`:11-19`), `#evaluateDisasterAid` (`:355-373`)
- **Why it matters**: the same event list serves feed and grazing and includes heat waves and cold snaps. Eligibility only tests event presence on the loss day - there is no drought index, forage production shortfall, or pasture condition input - so a grazing claim pays for an event that may not have damaged forage.
- **Re-verified**: the event list (`:11-19`) and the only event test, `disasterEventActiveOnDay` (`:365`), which checks membership and tick coverage (`:121-144`) (source-verified).
- **Exact fix**: require a forage-loss measure for grazing claims (e.g. a pasture condition or forage production delta persisted by the event system) before `evaluateDisasterAid` returns `OK`, and partition events by aid kind.
- **Regression scenarios**:
  - Positive: heat wave with no forage shortfall -> rejected (`NO_FORAGE_LOSS`).
  - Negative: drought with a recorded forage shortfall -> `OK`.

## GR-04 - Insurance indemnity does not offset prior disaster aid

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `disaster-aid.ts#insuredRecoveryCentsForEvent` (`:165-191`); `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` (no disaster reference)
- **Why it matters**: the shared-cap check counts insurance only if the policy is already settled at claim time. `insuranceSettlementNight` runs on day 365 with no knowledge of aid paid, so aid + later indemnity can exceed the cap - the prompt's "stacking with feed aid or insurance is bounded" is only one-directional.
- **Re-verified**: `insuredRecoveryCentsForEvent` requires `policy.settledYear === yearIndex` (`:171-177`); `insuranceSettlementNight` posts the full indemnity to cash/other_income (`insurance-night.ts:340-366`) with no disaster reference (source-verified; grep for `disaster` in that file returns nothing).
- **Exact fix**: at insurance settlement, reduce the indemnity by disaster aid already paid for the same event/field/year (or record a recovery ledger both paths consult).
- **Fix note**: scope the offset to policies whose loss day falls inside the same event and year, and never below zero; an unconditional offset would regress ordinary indemnities. This fix and NEW-02 both touch the aid/insurance recovery accounting and should land together.
- **Regression scenarios**:
  - Positive: aid paid, then insurance settles -> combined recovery ≤ `acres × 12,000`.
  - Negative: insurance alone still pays the policy amount when no aid was received.

## GR-05 - 45-day lag truncated at year end

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `disaster-aid.ts:507`; `src/farmbench/tools/registry/disaster-aid.ts:266-268`
- **Why it matters**: `dueDay = min(365, reportedDay + 45)` with `dueYearIndex` derived from the clamped value makes late-season claims pay early rather than in the next year.
- **Re-verified**: `engine/disaster-aid.ts:507`; `tools/registry/disaster-aid.ts:266-268` (source-verified).
- **Exact fix**: return the unclamped due day and roll the year in the caller (pattern at `programs.ts:415-418`).
- **Fix note**: the pattern is at `src/farmbench/tools/registry/programs.ts:415-418`; the clamp in `evaluateDisasterAid` must be removed for it to work. Same defect as feed FD-02.
- **Regression scenarios**:
  - Positive: report day 340 -> due next year day 20.
  - Negative: report day 100 -> due day 145 same year.

## GR-06 - Status `kind` silently coerces unknown values to feed

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/quotes.ts:905-906`
- **Why it matters**: a typo like `kind: 'graze'` returns feed status, so an agent may read the wrong pool/documents.
- **Re-verified**: `kind = stringArgAny(input, 'kind') || 'feed'` then `kind === 'grazing' ? 'grazing' : 'feed'` (`quotes.ts:905-906`; the original `:903-907` range was slightly stale) (source-verified).
- **Exact fix**: validate against `DISASTER_AID_KINDS` and return `VALIDATION_ERROR` otherwise.
- **Regression scenarios**:
  - Positive: `kind: 'graze'` -> `VALIDATION_ERROR`.
  - Negative: `kind: 'grazing'` -> grazing status.

## GR-07 - Filing requires the full document union

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/logistics.ts:2168-2177`; `disaster-aid.ts:55-58`
- **Why it matters**: a grazing filing is required to include `feed_inventory`, which a grazing claim never uses, so the required-document set is inconsistent between filing and claim.
- **Re-verified**: `logistics.ts:2168-2177`; `REQUIRED_AID_DOCUMENTS` (`engine/disaster-aid.ts:55-58`) (source-verified).
- **Exact fix**: require `aidRequiredDocuments(kind)` at filing, or accept `kind` on the filing tool.
- **Fix note (needs improvement)**: `recordAidFiling` keeps one filing per event/year (`engine/disaster-aid.ts:88-108`), shared by grazing and feed. A kind-specific filing requirement means the second kind's filing replaces the first and both kinds cannot be claimed on the same event. Store filings per `event/kind/year`, or keep the union and disclose the full set in the claim tool. Same defect as feed FD-04.
- **Regression scenarios**:
  - Positive: grazing filing with `pasture_records` + `loss_evidence` -> `OK`.
  - Negative: missing `loss_evidence` -> `MISSING_DOCUMENT`.

## New findings (enhancement pass)

## NEW-01 - 30-day notice and loss day trust caller-supplied days, not the clock

- **Severity**: High
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/disaster-aid.ts:112`, `:157-171`; `src/farmbench/engine/disaster-aid.ts:360-384`; `src/farmbench/engine/non-crop-insurance.ts:103-117`
- **Why it matters**: `reportedDay` is whatever the caller passes (only integer/range validated), and neither `lossDay` nor `reportedDay` is compared with `state.clock.day`; `AidFiling` stores no filing day. A late claim can assert an in-window `reportedDay`, and a future loss day that an event covers is accepted. The 30-day notice window is not actually enforced. Same defect as feed NEW-01.
- **Exact fix**: derive `reportedDay` from `state.clock.day` (echo the caller value in `ignoredArgs`, as `tools/registry/insurance.ts:489`, `:923`, `:1221` do), reject `lossDay > state.clock.day`, and persist `filedDay` in `AidFiling`.
- **Regression scenarios**:
  - Positive: loss on day 10, claim on day 60 with `reportedDay: 20` -> `DEADLINE_PASSED`.
  - Negative: loss on day 10, claim on day 20 -> `OK`.

## NEW-02 - Insurance recovery is double-counted in the shared recovery bucket

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/disaster-aid.ts:278-284` (bucket write); `src/farmbench/engine/disaster-aid.ts:193-211` (read), `:181-190` (insurance sum)
- **Why it matters**: `priorRecoveryCents` already includes settled insurance, but the write persists `priorRecoveryCents + paymentCents` into the aid bucket. The next claim reads the bucket and adds the same insurance again, shrinking the remaining cap twice and causing a false `RECOVERY_CAP_EXCEEDED` or underpayment. `apply_grant` has the same write (`tools/registry/programs.ts:485-486`). This is the opposite direction to GR-04 (insurance settled before vs after the claim).
- **Exact fix**: store aid-only cents in the bucket (`priorRecoveryCents - insuredRecoveryCentsForEvent(...) + paymentCents`) or keep separate aid and insured buckets; apply to both writers.
- **Regression scenarios**:
  - Positive: insurance settles 500,000 c on event E; claim pays P; a second claim sees prior recovery = aid + 500,000 once, not twice.
  - Negative: no insurance settlement -> unchanged.

## Enhancement pass summary

| ID | Original severity | Disposition | Enhanced severity |
| --- | --- | --- | --- |
| GR-01 | High | Corrected (symbol file, scope) | High |
| GR-02 | Medium | Confirmed | Medium |
| GR-03 | Medium | Confirmed | Medium |
| GR-04 | Medium | Confirmed | Medium |
| GR-05 | Medium | Confirmed | Medium |
| GR-06 | Low | Confirmed | Low |
| GR-07 | Low | Confirmed | Low |
| NEW-01 | - | New | High |
| NEW-02 | - | New | Medium |

Counts: 6 confirmed, 1 corrected, 0 invalidated, 2 new.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-DISASTER-DAYS` - Disaster notice window and loss day use the persisted clock. Source: `tools/registry/disaster-aid.ts; engine/disaster-aid.ts; tools/registry/logistics.ts`. Test: `tests/unit/tools/enh-disaster-notice-days.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
