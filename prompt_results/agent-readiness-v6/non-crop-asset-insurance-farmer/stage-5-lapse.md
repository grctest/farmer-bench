# Stage 5 — Lapse, re-enrolment and durability

**Question.** Does a lapsed year pay nothing, is the denial observable, and does a
second claim on the same loss get refused? Does the indemnity survive tick and year
boundaries?

**Answer. Yes.** This is the only stage where every applicable gate passes. Lapse is
derived from persisted `noncrop_lapsed:` / `noncrop_reenroll:` markers, the claim path
fails closed with `CLAIM_DENIED` and `policyActive:false`, `renew_non_crop_policy`
restores eligibility, and settled markers plus the ledger survive the year reset.
`renew_non_crop_policy` is the one non-crop tool whose exported schema **does**
include `policy_id`. **Stage functional.**

## Gate classification

| Gate | Status | Basis |
| --- | --- | --- |
| Exposed | PASS | `renew_non_crop_policy` exported with `policy_id`; `get_insurance_status` publishes `active`; lapse notice is in the inbox. **source-verified**. |
| Reachable | PASS | Registered, admitted, phase `M/A/E`, no prerequisite; requires an existing policy (`UNKNOWN_POLICY` otherwise). **source-verified**. |
| Executed | PASS | `settleDueNonCropPremiums` writes `noncrop_lapsed:<policy>:<year>` and a `NON_CROP_LAPSED` notice when inactive; `renew_non_crop_policy` writes `noncrop_reenroll:<policy>:<year>:<day>`. **source-verified**. |
| Effective | PASS | `policyActive` consults day, re-enrol day and year context; `claim_non_crop_loss` returns `CLAIM_DENIED` when not active. **source-verified**. |
| Observable & recoverable | PASS | `active:false` in `get_insurance_status`; `NON_CROP_LAPSED` notice; denial reason "policy lapsed; re-enrol before claiming"; recovery via `renew_non_crop_policy`. **source-verified**. |
| Settled & durable | PASS | Lapsed year posts no indemnity; paid claim ledger + `funds` markers persist across `clock.yearIndex` rollover. **source-verified**. |
| Repeatable & economical | PASS | Second claim on the same loss → `ALREADY_FILED`; `claimNoticeMet(..., alreadySettled)` also returns false. **source-verified**. |

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Lapse marker written by Night | `engine/non-crop-insurance.ts#settleDueNonCropPremiums:779-806` — `policyActive(...)` false → `noncrop_lapsed:<policy>:<year>` + `NOTICE-NONCROP-LAPSED-...` (`NON_CROP_LAPSED`) | source-verified |
| Lapse year read | `#nonCropLapsedYear:196-212` scans `noncrop_lapsed:` applications; `#nonCropReEnrolledYear:215-235`, `#nonCropReEnrolledDay:729-745` scan `noncrop_reenroll:` | source-verified |
| Activity predicate | `#policyActive:164-193` — day/re-enrol window plus `yearContext` (lapsed year must be re-enrolled in the current year) | source-verified |
| Claim fail-closed | `tools/registry/insurance.ts:1567-1576` (active), `:1587-1606` (`CLAIM_DENIED`, `policyActive:false`, reason) | source-verified |
| Read-back shows active | `tools/registry/observe.ts#get_insurance_status:1229-1244` computes `active` with the same `policyActive` + year context | source-verified |
| Re-enrol tool | `tools/registry/insurance.ts#renew_non_crop_policy:1399-1438` appends `noncrop_reenroll:<policy>:<year>:<day>`; static exported schema includes `policy_id` | source-verified |
| Notice window also refuses late claim | `non-crop-insurance.ts#claimNoticeMet:101-115`, `CLAIM_NOTICE_DAYS=30` (`:98`); `nonCropObservedLoss:129-168` derives the day from the record | source-verified |
| Second claim refused | `registry/insurance.ts:1547-1564` (`ALREADY_FILED` via `nonCropSettledClaimKey`); `#isNonCropClaimSettled:388-397`; `claimPayoutCents:136` already-settled guard | source-verified |
| Durability across boundary | `programsState.funds` markers and ledger postings are persisted state; `computeNav` reads `finance.cashCents` (`scoring.ts:839`) after Night settlement | source-verified |
| Renewal-premium consequence of claims | `non-crop-insurance.ts#renewalPremiumCents:244-259`; claim count key `#nonCropClaimCountKey:364-366`, incremented at `registry/insurance.ts:1642` and read at Night `non-crop-insurance.ts:808-813` | source-verified |

## Complete trace

| Element | Current reality |
| --- | --- |
| **Public tool / action** | `renew_non_crop_policy` (order 32.2, phase `M/A/E`); `get_insurance_status` (order 29, phase `*`); `claim_non_crop_loss` denial path (order 32.3). |
| **Exact schema** | `renew_non_crop_policy` exported with `policy_id`, `action`, `verb` and generic keys — operable. Lapse is otherwise derived, not invoked by a dedicated tool. |
| **Registration / availability predicate** | `insuranceToolEntries` → `TOOL_REGISTRY`; `isAgentAdmitted`; phase/`available`/`prerequisite` filters (none restrict these tools). |
| **Handler** | `registry/insurance.ts:1407-1436` (renew); `settleDueNonCropPremiums:762-859` (Night lapse); `claim_non_crop_loss:1448-1678` (denial). |
| **Engine mutation** | Appends `noncrop_reenroll:` or `noncrop_lapsed:` application strings; posts no indemnity for a lapsed policy; posts one indemnity for an active, timely, un-settled loss. |
| **Scheduler / Night caller** | `settleDueNonCropPremiums` invoked by `lending-night.ts#settlementSweepsNight:114` every Night; `policyActive` re-evaluated on each claim. |
| **Persisted state / invariants** | `programsState.applications` markers and `funds` settled/claim keys; `decodeNonCropPolicy`/`findNonCropPolicy` parse only the `noncrop_policy:` rows. No dedicated invariant (NCAI-11, Low). |
| **Observation / alert** | `NON_CROP_LAPSED` and `NON_CROP_PREMIUM_DUE` notices; `get_insurance_status.nonCropPolicies[].active`; `CLAIM_DENIED` data (`policyActive`, `reason`, `noticeDays`). |
| **Ledger / NAV settlement** | No posting in a lapsed year; a paid claim posts once to `cash`/`other_income` and persists. `computeNav` counts cash once. |
| **Exact source symbol** | `src/farmbench/engine/non-crop-insurance.ts#policyActive`, `#nonCropLapsedYear`, `#nonCropReEnrolledYear`, `#nonCropReEnrolledDay`, `#settleDueNonCropPremiums`; `src/farmbench/tools/registry/insurance.ts#renew_non_crop_policy`. |
| **Evidence class** | source-verified; no runtime/dispatcher probe. |

## Findings raised here

None. The durable/repeatable loop is implemented. (NCAI-11 — no non-crop invariant —
is a cross-stage Low and is listed in `findings-and-fixes.md` for completeness.)

See [findings-and-fixes.md](findings-and-fixes.md).
