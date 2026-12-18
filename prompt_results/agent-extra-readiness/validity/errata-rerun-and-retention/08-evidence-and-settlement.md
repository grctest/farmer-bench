# Stage 8 - Evidence and settlement

## What this stage asks

Does stale evidence get rejected and a non-harness replacement blocked, or are these advisory?

## What the docs promise

`lat.md/validity-evidence.md#Errata and retention` (line 55): errata corrections recompute saved score components; `recoverPlantedReportingBug` checks "that both the original and corrected evidence survive". `lat.md/scoring.md#Rankability and validity gates` (lines 55-67): V2 checks "outcome handling" and "only `harness_error` needs a same-seed replacement".

## What the code does

### Non-harness replacement: blocked where reached

- `src/farmbench/season/manager.ts#replaceHarnessFailedAttempt` throws for any non-`harness_error` attempt (lines 288-295).
- `src/farmbench/validity/retention.ts#assertReplacementOnlyForHarnessError` throws for the same case (lines 79-81), reached from `src/farmbench/season/reports.ts#assertReplacementEvidence` (lines 701-704).
- No replacement exists anywhere else: `orchestrateSeason` never creates one (grep over `orchestration.ts` for `replacement`: zero), and no tool exposes it.

So a non-harness replacement is blocked on the manager and report paths, but the check is skipped when `writeSeasonReport` is called without attempts (M-8), and the publish path does not know about replacements at all (stage 7, H-1).

### Stale evidence: not rejected on the publication path

There is no settlement consumer for errata. `ERRATA_REGISTER` is read only by `src/farmbench/validity/capabilities.ts#capabilityEnforcementReport` (lines 372-376), and that evidence is discarded (M-2). No stored `RunResultRecord`, manifest or score is ever corrected or invalidated by an erratum: `recomputeReportingErratum` is a pure function, and `createErrataRecord`/`recoverPlantedReportingBug` are not called outside tests. The E3 "correction pipeline" therefore corrects nothing persisted.

`recoverPlantedReportingBug` (`src/farmbench/validity/errata.ts`, lines 156-170) validates the record, recomputes the corrected profit and returns `{ errata, corrected }`. It does not retain, compare or return the original `saved` evidence, so the doc's claim that both survive is not true of the code. The original survives only because the caller still holds it - nothing in the function proves it.

### V2's same-seed replacement check

`src/farmbench/validity/gates.ts#evaluateOutcomes` (lines 838-878) does:

```
if (
  requiresSameSeedReplacement(outcome.status) &&
  outcome.replacementSeedSame !== true &&
  outcome.replacementOfRunId === undefined
) failures.push(outcome.runId);
```

`src/farmbench/runner/rankability.ts#requiresSameSeedReplacement` (93-97) is true only for `status === 'harness_error'`. Consequences:

- If a replacement is linked (`replacementOfRunId` defined) but ran on a *different* seed (`replacementSeedSame: false`), the gate passes. The seed check only applies when the link is absent.
- `replacementSeedSame` has no producer anywhere in `src`/`scripts` (grep: only the type and the gate), so the only automated path is the bare link.
- V2 evidence itself is opt-in; no collector builds `OutcomeHandlingEvidence` (grep over `src`: only tests and the evidence pass-through).

### Manifest no-overwrite and scoring binding do work

- `src/farmbench/season/manifests.ts#writeSeasonManifest` (lines 184-242) writes exclusively with `writeFileAtomicExclusive` and throws when an existing manifest has different canonical content (230-240). `readSeasonManifest` re-derives content hashes and verifies archive roots by default (245-289).
- V1's scoring binding uses the live `SCORING_POLICY_HASH` (`production-verifiers.ts` line 120; `gates.ts` lines 764-781), so a scoring-policy change does invalidate old evidence.

## Findings

| Id | Severity | Finding |
| --- | --- | --- |
| M-5 | Medium | V2's replacement check passes whenever `replacementOfRunId` is present, even with `replacementSeedSame: false`; `replacementSeedSame` has no producer, and no collector builds V2 evidence. |
| M-3 | Medium | Errata corrections never reach settlement: no stored record is corrected or invalidated by `ERRATA_REGISTER`; the register's `requiresRerun` is advisory. |
| L-1 | Low | `assertReplacementChain` passes season identity as `sameSeed`. |
| L-3 | Low | `recoverPlantedReportingBug` does not retain or return the original evidence, contrary to the documented "both survive" check. |

## What works

- Non-harness replacement is refused at the manager and retention seams.
- Scoring-policy drift *is* caught by V1 because the verifier is live-bound.
- Season manifests cannot be silently overwritten; archive roots are re-verified on read.

## How to fix

- Fix V2: `requiresSameSeedReplacement(...) && outcome.replacementSeedSame !== true` should fail regardless of `replacementOfRunId`, and `replacementSeedSame` should be derived from the failed/replacement manifests rather than accepted as a caller boolean.
- Add a settlement step that applies `ERRATA_REGISTER` corrections to stored score cards (recompute via `recomputeReportingErratum`, persist the corrected card with a reference to the erratum id, and keep the original), or delete the E3 claim from the docs.
- Make `recoverPlantedReportingBug` return both `original` and `corrected` (or assert the original is still in the retained index).
- Add a V2 collector in `scripts/validity-gates.ts#runCollection` that derives outcome rows from the season manifest.
