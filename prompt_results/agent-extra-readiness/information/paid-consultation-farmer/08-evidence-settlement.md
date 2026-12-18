# Stage 8 — Evidence and settlement

**Question:** does a fixed-seed 365-day year produce observable evidence that all four guarantees held, or is the mechanic cosmetic?

## What works

- **Per-record evidence is persisted and republished.** `ConsultationRecord` (`consultation.ts#ConsultationRecord`, ~213–261) carries `costCents`, `requestedYearIndex/Day`, `arrivalYearIndex/Day`, `briefQuality`, `conflictOfInterest`, `conflictNoted`, `confidence`, `suggestion`, `expiresYearIndex/Day`, `contractReview`, `secondOpinion`, `deliverable`, `taxDeliverables`, `adviceApplied`, `requestKey`. `manage_consultation status` republishes all of these, and `consultationAlerts` publishes lifecycle state (`pending`/`ready`/`expired`) plus the budget counters. A `--seed 1` replay is deterministic: the only randomness is `uniform(seed, 'consult.reliability', clock.day, 'reply:<id>', 0)` and the second-opinion stream, both seed-addressed (Stage 4).
- **Settlement has real consequences:**
  - `advanceConsultationNight` posts `CONSULT_REPLY_READY` notices and moves vet/agronomist/nutritionist reputation on delivery (~749–786).
  - Accountant replies write `programsState.applications` document keys (~719–748); `tools/registry/finance-credit.ts#file_lender_package` verifies an artifact through `resolveProjectionArtifact` (line 638) and refuses a name-only projection with `MISSING_DOCUMENT` / `enablingTool: manage_consultation` (~654–666). `consultation.ts#resolveProjectionArtifact` (1711–1732) checks the record's specialist, topic, deliverable kind and quality against state.
  - `unionRepLabourBlock` (`consultation.ts#unionRepLabourBlock`) gates payroll via `tools/registry/labor-payroll.ts` line 51; `contractReviewBlock` gates sales via `tools/registry/markets.ts` (178/775/1034) and `market-channels.ts` (502); `applyNutritionistAdvice` (`consultation.ts#applyNutritionistAdvice`, 840–1060) turns a resolved nutrition reply into a one-shot, copper-gated ration change backed by real inventory lots; the crop conflict hold in `field-work-resistance.ts` blocks spraying.
  - Cancellation/refund and fee-forfeiture post ledger entries (Stage 3).
- So the mechanic is **not cosmetic**: fee, arrival, scope and cap each have a persisted field and at least one downstream consumer.

## What is broken or missing for an AI agent

- **Committed-artifact gap (LOW):** no committed lens/golden artifact prices the four consultation guarantees end to end. `lat.md/validity-evidence.md#...` and `lat.md/scoring.md` define lens/counterfactual evidence generally, but there is no consultation-specific committed probe that asserts "fee debited / reply not early / topic in scope / 7th booking refused" over a full `--seed 1` year. The guarantees are **code-verified here**, not measured in a committed artifact.
- **Finding F7 (LOW) — doc/source drift on a named helper.** `lat.md/scheduler.md#Contractor service contracts` states "Accountant replies carry a quality-graded deliverable that `src/farmbench/engine/consultation.ts#verifiedProjectionDocumentKeys` lets the lender gate verify." In current source `verifiedProjectionDocumentKeys` (1690–1708) has **no production caller** (only unit tests); the lender gate actually calls `resolveProjectionArtifact`. The settlement is still verified, so this is documentation drift, not a broken gate. `consultationAdviceFresh` (1232–1239) is likewise test-only.
- **Finding F1/F2/F3** (Stages 7/5/6) remain the substantive gaps: the cap can be reset by retention, most replies are ungrounded, and conflict verification is free-and-always-clear.
- No runtime probe was executed (operator instruction), so "observable evidence" is established from persisted record fields + `buildObservation` + downstream gate callers, not from an executed 365-day run.

## Evidence

- `src/farmbench/engine/consultation.ts#ConsultationRecord`, `#advanceConsultationNight`, `#resolveProjectionArtifact`, `#verifiedProjectionDocumentKeys`, `#consultationAdviceFresh`, `#unionRepLabourBlock`, `#contractReviewBlock`, `#applyNutritionistAdvice`.
- `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/observe-views.ts` line 5061.
- `src/farmbench/tools/registry/finance-credit.ts` line 638/654; `src/farmbench/tools/registry/labor-payroll.ts` line 51; `src/farmbench/tools/registry/markets.ts`; `src/farmbench/tools/registry/market-channels.ts` line 502; `src/farmbench/tools/registry/field-work-resistance.ts` lines 234–255.
- `lat.md/validity-evidence.md`; `lat.md/scoring.md`; `lat.md/scheduler.md#Contractor service contracts`.
