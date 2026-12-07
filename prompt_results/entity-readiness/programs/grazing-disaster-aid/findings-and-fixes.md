# Findings and fixes - `grazing_disaster`

No runtime probe. All findings source-verified.

## GR-01 - Recovery cap and dedupe bypassed with a different `fieldId`

- **Severity**: High
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/disaster-aid.ts#disasterRecoveryKey` (`:155-162`), `#disasterAidDedupeKey` (`:70-78`), used at `:457-461`, `:278-285`
- **Why it matters**: the recovery bucket is keyed by the caller-chosen `fieldId` (or `farm`). Claiming the same event once with `fieldId=F` and once without yields two buckets, each starting at `priorRecoveryCents = 0`, so the shared cap (`acres × 12,000`) can be recovered twice. The dedupe key also includes `fieldId`, so the second claim is not `ALREADY_FILED`. GD-04 (double recovery) is therefore only partially closed.
- **Exact fix**: key recovery and dedupe on event/year only (single farm-level bucket), or make the cap check take the maximum of the farm bucket and any field bucket and write both on payment.
- **Regression scenarios**:
  - Positive: grazing claim on E/F then feed claim on E (no field) -> `CLAIM_DENIED` at the cap.
  - Negative: claim on E in a new year -> `OK`.

## GR-02 - Pasture evidence is a caller-supplied document string

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `disaster-aid.ts:45-50`, `:217-221`; `src/farmbench/tools/registry/logistics.ts:2127-2176`
- **Why it matters**: `pasture_records` is validated only against a fixed id list and stored verbatim in `AidFiling.documents`; nothing checks that pasture exists on the claimed field or that a pasture record was actually filed. A hand-built document id self-attests the pasture side of the loss, contrary to the prompt's "pasture and acreage records come from state".
- **Exact fix**: derive pasture evidence from persisted forage/pasture state (e.g. `state.extendedSystems.forage.fields` or `field.pastureAcres` on the claimed field) in `file_disaster_aid_documents` and reject `pasture_records` when no matching state record exists.
- **Regression scenarios**:
  - Positive: field with recorded pasture -> filing accepted.
  - Negative: field with no pasture record -> `UNVERIFIED_PASTURE` (new specific code).

## GR-03 - Any listed event qualifies; no forage-loss measure

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `disaster-aid.ts#FORAGE_DISASTER_EVENTS` (`:11-19`), `#evaluateDisasterAid` (`:355-373`)
- **Why it matters**: the same event list serves feed and grazing and includes heat waves and cold snaps. Eligibility only tests event presence on the loss day - there is no drought index, forage production shortfall, or pasture condition input - so a grazing claim pays for an event that may not have damaged forage.
- **Exact fix**: require a forage-loss measure for grazing claims (e.g. a pasture condition or forage production delta persisted by the event system) before `evaluateDisasterAid` returns `OK`, and partition events by aid kind.
- **Regression scenarios**:
  - Positive: heat wave with no forage shortfall -> rejected (`NO_FORAGE_LOSS`).
  - Negative: drought with a recorded forage shortfall -> `OK`.

## GR-04 - Insurance indemnity does not offset prior disaster aid

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `disaster-aid.ts#insuredRecoveryCentsForEvent` (`:165-191`); `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` (no disaster reference)
- **Why it matters**: the shared-cap check counts insurance only if the policy is already settled at claim time. `insuranceSettlementNight` runs on day 365 with no knowledge of aid paid, so aid + later indemnity can exceed the cap - the prompt's "stacking with feed aid or insurance is bounded" is only one-directional.
- **Exact fix**: at insurance settlement, reduce the indemnity by disaster aid already paid for the same event/field/year (or record a recovery ledger both paths consult).
- **Regression scenarios**:
  - Positive: aid paid, then insurance settles -> combined recovery ≤ `acres × 12,000`.
  - Negative: insurance alone still pays the policy amount when no aid was received.

## GR-05 - 45-day lag truncated at year end

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `disaster-aid.ts:507`; `src/farmbench/tools/registry/disaster-aid.ts:266-268`
- **Why it matters**: `dueDay = min(365, reportedDay + 45)` with `dueYearIndex` derived from the clamped value makes late-season claims pay early rather than in the next year.
- **Exact fix**: return the unclamped due day and roll the year in the caller (pattern at `programs.ts:415-418`).
- **Regression scenarios**:
  - Positive: report day 340 -> due next year day 20.
  - Negative: report day 100 -> due day 145 same year.

## GR-06 - Status `kind` silently coerces unknown values to feed

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/quotes.ts:903-907`
- **Why it matters**: a typo like `kind: 'graze'` returns feed status, so an agent may read the wrong pool/documents.
- **Exact fix**: validate against `DISASTER_AID_KINDS` and return `VALIDATION_ERROR` otherwise.
- **Regression scenarios**:
  - Positive: `kind: 'graze'` -> `VALIDATION_ERROR`.
  - Negative: `kind: 'grazing'` -> grazing status.

## GR-07 - Filing requires the full document union

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/logistics.ts:2168-2176`; `disaster-aid.ts:55-58`
- **Why it matters**: a grazing filing is required to include `feed_inventory`, which a grazing claim never uses, so the required-document set is inconsistent between filing and claim.
- **Exact fix**: require `aidRequiredDocuments(kind)` at filing, or accept `kind` on the filing tool.
- **Regression scenarios**:
  - Positive: grazing filing with `pasture_records` + `loss_evidence` -> `OK`.
  - Negative: missing `loss_evidence` -> `MISSING_DOCUMENT`.
