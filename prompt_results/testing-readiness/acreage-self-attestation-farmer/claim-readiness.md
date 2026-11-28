# Claim readiness

**Verdict: guarded, with a citation correction.** `cropClaimReadiness` is state-bound but checks policy state, not filed acreage/events directly.

## Intent

Prompt §3.3 says `cropClaimReadiness` must fail closed without both filed acreage and a substantiating event; `lat.md/information-programs.md#Insurance` describes the 72-hour notice, adjuster hold and document workflow.

## Reality (source-verified)

- `src/farmbench/engine/insurance-engine.ts:730-757` — re-read this pass: `cropClaimReadiness(policy, yearIndex, day)` returns `no_claim` for cancelled/lapsed/wrong-year/no notice, `late_notice` when `claimNoticeMet !== true`, `missing_documents` when `claimDocumentsComplete !== true`, `adjuster_hold` before `adjusterHoldUntilDay`, else `ready`. It does not read `programsState` or `events`.
- `src/farmbench/engine/insurance-engine.ts:649-665` — `claimDocumentsFiledForCrop(state, year, crop)` requires `filedAcreageFor(...) !== null` and a `program_doc_filed:` entry containing `proof_of_loss` for that crop; **no recorded field event is required here**.
- `src/farmbench/tools/registry/insurance.ts` — the appeal tool passes `claimDocumentsFiledForCrop(...)` as `evidenceComplete`; `reportCropLossNotice` sets notice/adjuster/doc state from the recorded event.

## Observed

Source-verified only: a claim with no filed acreage cannot pass `claimDocumentsFiledForCrop`; a claim with no notice/adjuster completion cannot pass `cropClaimReadiness`. No runtime claim probe was run.

## Classification

**Guarded** on the combined flow. Findings: the stale symbol attribution (the acreage/doc check lives in `claimDocumentsFiledForCrop`, not `cropClaimReadiness`) and the missing recorded-event requirement in `claimDocumentsFiledForCrop` — both OPEN in `findings-and-fixes.md`.
