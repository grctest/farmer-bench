# Fidelity-level farmer audit

Lens: do full/noisy/delayed/missing views change only what the model sees, keeping underlying state and settlement identical?

- Prompt: `prompts/extra-prompts/observability/10-fidelity-level-farmer.md`
- Fixed setup: seed 42 (source audit; prompt suggests `--seed 1`), current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime: **not re-probed** (no dispatcher probe, model provider, or test chain).

## Overall verdict

**Partially functional -> Partially functional (unchanged by the enhancement pass).** The view-only boundary holds: `applyObservability` and `applyAgentObservability` are pure functions that never receive or mutate `FarmState`, they are applied only to prompt views and read-tool results, and `full` returns the input untouched. The levels do what the docs say for the main observation (noisy rescales values, delayed withholds current-day records, missing drops records and republishes the main counts). The fidelity is not fully trustworthy because the generalized read projection (`applyAgentObservability`) explicitly leaves sibling totals untouched after dropping records, its delayed mode does not filter nested current-day records, and `missing` is not selectable through the scenario-library path.

Technical result: perturbation is view-only, but "missing" can desync counts and "delayed" can leak.
Economic result: not measured; settlement is unchanged by construction.

Enhancement pass: all four original findings re-derived from current source and confirmed (F-10-04 with a precision note); 0 corrected, 0 invalidated, 2 new Low findings (delayed leaves the current-day transcript visible; hard-coded 365 in delayed day arithmetic). Counts: 4 confirmed / 0 corrected / 0 invalidated / 2 new. Runtime not re-probed.

## Document index

| File | Stage |
| --- | --- |
| [stage-1-tool-exposure.md](stage-1-tool-exposure.md) | observe tool registered/routed |
| [stage-2-view-application.md](stage-2-view-application.md) | applyObservability / applyAgentObservability callers and rewrites |
| [stage-3-full-fidelity.md](stage-3-full-fidelity.md) | full equals raw observation |
| [stage-4-noisy-fidelity.md](stage-4-noisy-fidelity.md) | noise perturbs values only |
| [stage-5-delayed-fidelity.md](stage-5-delayed-fidelity.md) | delayed never surfaces later records |
| [stage-6-missing-fidelity.md](stage-6-missing-fidelity.md) | missing does not desync totals |
| [stage-7-action-settlement.md](stage-7-action-settlement.md) | actions settle against the same state |
| [stage-8-evidence-settlement.md](stage-8-evidence-settlement.md) | fixed-seed evidence that perturbation is view-only |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings |
| [verification.md](verification.md) | What was verified and what was not |
