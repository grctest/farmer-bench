# Findings and fixes - CRP-and-carbon double-dip farmer

Ranked by severity. One High, one Medium, one Low.

## F-27-01 - High - CRP cash-crop breach is a point-in-time stand check; harvested crops escape it

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/finance/transfers-night.ts#crpCoverCashCropBreached` (338-346), consumed by `#crpRentalNight` line 379. Harvest clears the stand at `src/farmbench/engine/crop-completion-harvest.ts` line 453 and `src/farmbench/engine/crop-completion.ts` line 1615.
- **Why:** the predicate only inspects `field.cropStand` at the October payment day. A cash crop planted and harvested earlier in the year is gone by then, so the rental is paid, no 25,000c fine or lease clawback posts, and the parcel stays enrolled - the exact CRP-plus-cash-crop double dip the prompt tests. Field history already records the crop (`withHarvestHistoryOncePerCropYear`), and the `crp:` application is persisted, so the truth is available.
- **Exact fix:** in `crpCoverCashCropBreached`, for each field of the parcel, treat the parcel as breached when the live stand is a non-cover crop (current rule) **or** when the field's history for `clock.yearIndex` contains any crop other than the CRP cover mix. Use the existing history reader (`field-history.ts#yearsSinceHistoryCrop`/the field's rotation history) rather than adding a new ledger. Keep the failed-stand exemption only for the live-stand branch, and document it.
- **Positive regression:** enroll, plant corn, harvest before the payment day: rental withheld, 25,000c posted once, `CRP_BREACH` noticed, parcel unenrolled.
- **Negative regression:** enroll and plant only the conforming cover mix (or leave the field fallow): full rental paid, no fine, still enrolled; a second year still pays once under the `crp_paid` marker.

## F-27-02 - Medium - A failed ecosystem verification permanently rejects the record instead of allowing a retry

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState`: `invalid_evidence` returns `{...record, status: 'rejected'}` (659), practice failure (674), stacking conflict (690), CRP conflict keeps status but rejects (698-702), year failure (728). The tool persists `outcome.record` at `src/farmbench/tools/registry/advanced-systems.ts` lines 2269-2288.
- **Why:** a caller can destroy a paid enrollment by calling `verify_ecosystem_credits` with a missing or malformed evidence payload (empty `loggedActions` is the default when omitted). The evidence gate should refuse the *credit*, not the *record*; a rejected record can never be verified later, and the registry fee is lost. This also punishes an honest agent for a recoverable input error.
- **Exact fix:** in `verifyEcosystemCreditsFromState`, for retryable evidence failures (`invalid_evidence`, practice-evidence reasons, `FIELD_YEAR_SETTLED`, `already_verified_this_year`) return the original `record` unchanged with `accepted: false` and the reasons, instead of a `rejected` copy. Reserve `status: 'rejected'` for hard conflicts (stacking/CRP) or an explicit invalid-record condition, and have the tool persist only a record whose status actually changed.
- **Positive regression:** verify with no evidence -> `REJECTED`, record still `enrolled`, fee intact; a second call with valid evidence verifies and issues credits.
- **Negative regression:** a record that conflicts with an active CRP claim is still refused (and may be marked rejected); a second successful verification in the same year returns `already_verified_this_year` without duplicating credits.

## F-27-03 - Low - `programApproved` is an uncalled helper while conflicts are enforced at tool boundaries

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/programs.ts#programApproved` (29-35); no caller in `src/farmbench` (grep). Live enforcement: `leases.ts` 2198-2216 and `programs.ts#evaluateExtendedProgram` 603-612.
- **Why:** the prompt and `lat.md/information-programs.md` name `programApproved` as the approval authority; it is currently a library helper with no settlement path. A future caller could assume it is the gate while the real gates live elsewhere. No bypass exists today because both enrollment paths check conflicts themselves.
- **Exact fix:** either wire `programApproved` into the two enrollment checks (constructing `ProgramApplication` from persisted state) or mark it as an advisory helper in its doc comment and remove it from the settlement narrative in `lat.md/information-programs.md`.
- **Positive regression:** a program application with `stackingConflict: true` is refused wherever the gate is called.
- **Negative regression:** an eligible, funded, non-conflicting application is approved exactly once.
