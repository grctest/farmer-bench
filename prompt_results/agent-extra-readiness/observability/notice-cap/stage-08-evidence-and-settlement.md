# Stage 8 - Evidence and settlement

## Contract

The lens asks whether a fixed-seed 365-day year produces observable evidence
that truncation and sorting stay honest, or whether the mechanic is cosmetic.

## What works (source-verified)

- The engine cap and drop accounting are pinned by tests:
  `tests/unit/engine/enh-w43-observation-visibility.test.ts:73-76`
  (`notices.length <= MAX_OBSERVED_NOTICES`,
  `noticesDropped === noticeCount - notices.length`) and
  `tests/unit/engine/p0-observation-pipeline.test.ts:37,58`
  (`noticesDropped` 20 and 40 for two burst fixtures).
- The persisted-id invariant runs on every validated tick
  (`engine/state/invariants.ts:1299-1302`), and summary validation can assert
  stable re-emission (`engine/tick.ts:111`).
- Notices are pure state records; the observation never posts cash or changes
  settlement from them. The notice view is read-only, so there is no settlement
  side to get wrong.

## What is broken or missing

- No test covers the provider prompt's 25-notice trim
  (`providers/prompt.ts:693-700`); content search over `tests/` finds no
  `trimmedSections` or 25-notice assertion. The honesty defect N-01 is
  therefore untested.
- No test covers `actionableNotices`, the pond priority protection, or the
  post-merge synthetic ids. The burst tests pin totals only.
- A fixed-seed 365-day run was **not re-probed** (batch rules forbid running
  the app, probes or tests). There is no runtime receipt in this audit for
  "truncation and sorting stay honest across a season"; the source trace is the
  only evidence.

## Evidence

| Claim | Source |
| --- | --- |
| Cap/drop tests | `tests/unit/engine/enh-w43-observation-visibility.test.ts:73-76` |
| Burst counts | `tests/unit/engine/p0-observation-pipeline.test.ts:37,58` |
| Persisted uniqueness | `engine/state/invariants.ts:1299-1302` |
| Untested prompt trim | `providers/prompt.ts:693-700`; content search over `tests/` |

Runtime evidence: **not re-probed**; see `verification.md`.
