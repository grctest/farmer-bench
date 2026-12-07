# Findings - crop-insurance evidence/indemnity

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365
days. Runtime not re-probed.

## CIE-04 - Prevented-planting and crop-loss claims have no shared per-acre-year key

- Severity: **High**
- Evidence class: source-verified
- Location: `src/farmbench/engine/insurance-engine.ts:438`
  (`preventedPlantingClaimKey`), `:447` (`settleDuePreventedPlanting`),
  `src/farmbench/engine/finance/insurance-night.ts:268` (`indemnityCentsFromPolicy`)
- Why it matters: a policy can collect a prevented-planting payment on its
  scheduled item and still collect a day-365 shortfall indemnity, because the
  PP path never stamps `policy.settledYear` and the indemnity path never reads
  the PP markers. That is a double payment for the same insured acre-year.
- Fix: give both paths one claim identity, e.g. have `settleDuePreventedPlanting`
  stamp the policy `settledCents`/`settledYear` (or a shared
  `claim_paid:<policy>:<year>` fund key) and have `insuranceSettlementNight`
  skip a policy whose shared key is consumed; or net PP acres out of
  `indemnityCentsFromPolicy`'s planted-acre base.
- Positive regression: file PP on a policy, settle it, then run day-365
  settlement - no second indemnity posts.
- Negative regression: a policy with a PP claim for unplanted acres and a
  genuine shortfall on *other* acres still pays the difference, without
  double-counting the PP acres.

## CIE-05 - Prevented-planting payout does not re-check coverage-void at settlement

- Severity: **Medium**
- Evidence class: source-verified
- Location: `src/farmbench/engine/insurance-engine.ts:447-529`
- Why it matters: `insuranceSettlementNight` withholds the crop-loss indemnity
  when `coverageVoidForFilings` reports a late/missing acreage report or sales
  closing (`insurance-night.ts:277-308`), but `settleDuePreventedPlanting` pays
  the scheduled item without that check. A policy that became void after filing
  can still be paid.
- Fix: call `coverageVoidForFilings(state.programsState?.applications ?? [],
  clock.yearIndex)` at the top of the PP due loop and, when voided, drop the
  item with a denial notice instead of posting.
- Positive regression: valid filings -> PP posts once.
- Negative regression: file PP, then remove/late the acreage report -> PP item is
  dropped with `INSURANCE_COVERAGE_VOID`, no cash posted.

## CIE-06 - `cropClaimReadiness` admits a caller-supplied document boolean

- Severity: **Medium**
- Evidence class: source-verified
- Location: `src/farmbench/engine/insurance-engine.ts:864-894`
- Why it matters: `documentsFiled ?? policy.claimDocumentsComplete` lets any
  caller assert evidence. Current callers pass derived values
  (`insurance-night.ts:314`) or omit it (`insurance.ts:543`), so this is latent,
  but the engine API is not fail-closed against a future caller.
- Fix: remove the optional parameter and derive evidence inside the function
  from `state` (pass `FarmState` instead of a boolean), or require the boolean to
  be `AND`-ed with `claimDocumentsFiledForCrop`.
- Positive regression: a properly filed claim returns `ready`.
- Negative regression: a caller passing `documentsFiled: true` with no filed
  documents still returns `missing_documents`.

## CIE-07 - `reportCropLossNotice` stores a caller attestation as `claimDocumentsComplete`

- Severity: **Low**
- Evidence class: source-verified
- Location: `src/farmbench/engine/insurance-engine.ts:834`
- Why it matters: the engine helper trusts `input.documentsComplete`. The tool
  currently derives it (`insurance.ts:507-532`), but the invariant
  (`invariants-insurance.ts:116-127`) validates only the stored boolean, so a
  direct engine caller could persist an unearned assertion.
- Fix: drop `documentsComplete` from `CropLossReportInput`; have the caller set
  it via `claimDocumentsFiledForCrop`, or have the invariant re-derive it.
- Positive regression: a documented loss persists `claimDocumentsComplete: true`.
- Negative regression: calling the helper with `documentsComplete: true` and no
  filed documents throws or persists `false`.
