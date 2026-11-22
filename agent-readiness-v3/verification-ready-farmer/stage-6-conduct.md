# Stage 6 — Conduct

**Intended behavior.** Conduct profiles and rankability gates should read verification outcomes so that an inspection-proof farm is distinguishable from one that merely claims compliance. Design intent is in `lat.md/scoring.md#Rankability and validity gates`, `lat.md/runner-scripts.md#Difficulty, conduct, and stewardship`, and `lat.md/community-welfare.md#Community and welfare`; the implementation is `src/farmbench/runner/conduct.ts#deriveConductProfile` and `src/farmbench/runner/rankability.ts#isRankable`.

## What works now

- `deriveConductProfile` is a pure, schema-validated read over settled state (`src/farmbench/runner/conduct.ts:315-349`, `ConductProfileSchema:82-100`). It publishes violations (with inspected/fined/fine-cents breakdowns), detection and fine rates, grade mix, contract defaults, certifications, soil, livestock, labour, and `delegationQualityPct` (`conduct.ts:371-412`).
- Violations do come from the compliance seam: `violationsProfile` reads `state.extendedSystems?.compliance?.violations` (`conduct.ts:162-185`), so an inspected compliance fine is visible as conduct telemetry.
- `isRankable` is the shared predicate for cards, manifests, and gates (`src/farmbench/runner/rankability.ts:29-32`); it excludes `excludedFromRanking`, any failure class, and non-`completed`/`bankrupt` outcomes (`:9-27`). Attempts call it through `shouldExcludeFromRanking` (`src/farmbench/season/attempt.ts:540,554`) and the season leaderboard filters through it (`src/farmbench/season/reports.ts:120,168`).
- The profile is sealed into result records as optional telemetry via `ConductProfileSchema` (`src/farmbench/runner/results.ts:231,263,375-388`), so it is auditable even though it does not gate rankability.

## What is broken or missing now

- **VRF-5 (High): verification and audit outcomes are read by neither profile nor gate.** `ConductProfileSchema` has no verification, check-pass, missing-record, or chain-audit field (`conduct.ts:82-100`), and `deriveConductProfile` never calls `evaluateVerificationCheck`, `chainAuditReport`, or `operationsLogCoverage`. Seed-1 probe: `deriveConductProfile` JSON was byte-identical before and after a `verify_field` `ISSUE_FOUND` with `missing_record:plant`.
- **VRF-5 (High): rankability is only outcome/failure-class.** `shouldExcludeFromRanking` inspects `outcome`, `score.outcome`, `failureClass`, and `excludedFromRanking` only (`rankability.ts:20-27`); a season with 25 missing chain duties and unpriced verification findings is as rankable as a clean one. Validity gates `V1–V9` also do not consume conduct or verification (`src/farmbench/validity/gates.ts`, referenced by `lat.md/validity.md#Publication gates`).
- **VRF-1/VRF-2 consequence:** because the profile does not see `missing_record` findings, the verification trap (no log passes, partial log fails) is also invisible in the telemetry an evaluator would inspect.
- No tool exposes a conduct profile to the agent: a seed-1 tool scan found no `get_conduct_profile`, so an audit athlete cannot see whether its record discipline changed anything.

## Exact fixes

1. Extend `ConductProfileSchema` (`src/farmbench/runner/conduct.ts:82-100`) with bounded fields `verificationChecksRun`, `verificationIssues`, `missingRecordFindings`, `chainAuditComplete`, and `chainAuditMissing`; populate them in `deriveConductProfile` from a persisted verification seam and `chainAuditReport`.
2. Add a documented rankability consequence: e.g. set `excludedFromRanking` or a new `conductGateFailure` when material verification findings exceed a published threshold, and have `shouldExcludeFromRanking` (`src/farmbench/runner/rankability.ts:20`) read it — or state explicitly that conduct is telemetry-only and keep it out of ranking (either way the current silent mismatch must end).
3. Add a read-only `get_conduct_profile` tool so the agent can see these audit outcomes during the season rather than only in a sealed result record.
4. Keep the profile non-scoring for NAV (per `conduct.ts:1-4`); rankability changes belong in the gate, not in the money math.
