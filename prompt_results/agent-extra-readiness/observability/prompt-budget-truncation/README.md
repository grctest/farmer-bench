# Prompt-budget-truncation farmer audit

Lens: does final prompt-window trimming preserve decision-critical alerts, deadlines and enabling tools?

- Prompt: `prompts/extra-prompts/observability/12-prompt-budget-truncation-farmer.md`
- Fixed setup: seed 42 (source audit; prompt suggests `--seed 1`), current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime: **not re-probed** (no scripted provider run, no transcript.json artifact captured, no test chain).

## Overall verdict

**Partially functional.** The trimming loop is real and ordered, `trimmedSections` records exactly which slices were cut, deadlines are not one of the trimmed slices, and the text `Available tools:` line is computed from the *untrimmed* severity-ranked observation, so the enabling tool named by a deadline survives trimming. The suspected "busy day drops the only deadline or enabling tool" defect is **not present** in the source as written. Two real budget gaps remain: a degraded context listing stops the schema size from being subtracted from the budget, and an unset output-token reserve lets the prompt consume the whole window.

Technical result: trimming is live and lossless for deadlines/enabling tools on the traced path; budget accounting is unsafe in degraded/default cases.
Economic result: not measured.

**Enhancement pass:** original verdict -> enhanced verdict: Partially functional -> Partially functional (unchanged). Counts: 3 confirmed / 1 corrected / 0 invalidated / 2 new. Corrected: F-12-01 (the plain `default` 12k source is not even flagged `contextDegraded`). New: NEW-01 (the notices trim keeps the id-sorted tail, not the actionable notices) and NEW-02 (`trimmedSections` can record no-op steps). Runtime not re-probed.

## Document index

| File | Stage |
| --- | --- |
| [stage-1-tool-exposure.md](stage-1-tool-exposure.md) | observe and enabling tools callable |
| [stage-2-window-discovery.md](stage-2-window-discovery.md) | `discoverObservationChars` |
| [stage-3-prompt-assembly.md](stage-3-prompt-assembly.md) | `buildDayPrompt` renders alerts/deadlines/tool line |
| [stage-4-overflow-detection.md](stage-4-overflow-detection.md) | busy day over budget |
| [stage-5-trim-steps.md](stage-5-trim-steps.md) | ordered `trimSteps` |
| [stage-6-deadline-survival.md](stage-6-deadline-survival.md) | approaching deadline survives |
| [stage-7-enabling-tool-survival.md](stage-7-enabling-tool-survival.md) | named tool survives in the tool line |
| [stage-8-evidence-settlement.md](stage-8-evidence-settlement.md) | transcript.json evidence |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings |
| [verification.md](verification.md) | What was verified and what was not |
