# Findings and fixes - errata rerun and retention

Verdict: **Conditional pass** (lens: a rule change forces a rerun and replacement-only retention bounds published evidence). Source-only audit; runtime not re-probed.

## Medium

### M-1 Rule-change rerun is enforced only by the release wrapper

- Evidence: `requiresRerunForRuleChange` (`src/farmbench/validity/errata.ts:114-120`) has one production caller, `evaluateRuleChangeRerun` (`scripts/release.ts:78-117`), invoked from `runReleaseWorkflow` (`release.ts:254-288`). Neither `evaluatePublicationGate` (`src/farmbench/validity/publish-gate.ts:47`) nor `writeSeasonReport` (`src/farmbench/season/reports.ts:587`) consults it.
- Impact: after a rule change, old evidence can be republished through `farmbench publish --evidence` or a season report.
- Fix: carry the committed rules/scoring hash in the evidence and reject mismatches in `evaluatePublicationGate` and `writeSeasonReport`.

### M-2 The errata register's `requiresRerun` is advisory-only

- Evidence: `errataGateEvidence` (`src/farmbench/validity/errata.ts:128-143`) is attached to the V9 report but `pass` ignores it (`src/farmbench/validity/capabilities.ts:333-349`); `ERRATA_REGISTER` rows carry `requiresRerun` (`errata.ts:20-33`) and nothing in `scripts/release.ts` reads the register.
- Fix: make a `requiresRerun` erratum fail a mandatory gate or block the release step.

## Low

### L-1 `assertReplacementChain` passes season equality as `sameSeed`

- Evidence: `sameSeed: failed.seasonId === replacement.seasonId` (`src/farmbench/validity/retention.ts:109`) while the helper's check and message are about seed reuse (`retention.ts:85-87`). The report-level check does compare seeds (`src/farmbench/season/reports.ts:672-674`).
- Fix: compare seeds in the retention helper (carry `seed` on `RetainedEvidenceRecord`).

### L-2 Adapter drift is reachable only through V12

- Evidence: `detectAdapterDrift` (`src/farmbench/validity/bundles.ts:86`) is called only by `assertSameAdapterEntry` (`bundles.ts:122`), which is called only from `evaluateDisclosureGate`'s adapter branch (`src/farmbench/validity/disclosure.ts:191`); V12 is conditional and never collected by release.
- Fix: compare official vs candidate provenance when a submission is validated, not only in V12.

## Info

### I-1 Replacement-only retention works end-to-end

`replaceHarnessFailedAttempt` rejects non-harness errors (`src/farmbench/season/manager.ts:286-292`), preserves the original seed and record, and is exported on the public season API (`src/farmbench/public/ops-season.ts:47`); `writeSeasonReport` validates the chain (`src/farmbench/season/reports.ts:593-595`, `:637-676`).
