# The prompt-budget-truncation farmer - audit report

Prompt: `prompts/extra-prompts/observability/12-prompt-budget-truncation-farmer.md`
Lens: final prompt-window trimming preserves decision-critical alerts, deadlines
and enabling tools.
Project: `/workspace/farmer-bench`.
Evidence: **source-only**. No scripted run, no dispatcher probe, no live model.
Runtime behavior is *not re-probed* (see [verification.md](verification.md)).

## Overall verdict

**PARTIAL - trimming is live and prioritised, but two observability gaps and one
missing evidence artifact remain.**

`buildDayPrompt` is the real per-round assembler and its trim chain runs in a
fixed order (notices, alerts, transcript, postings, events, infrastructure,
externalities, activity, tool-transcript, opportunities, weather, reputation,
yesterday) only while the rendered prompt is over budget. Alerts are
severity-ranked before the 25-item cap, deadline-bearing alerts get an 8-item
floor beyond the cap, deadlines themselves are never trimmed, and the final
hard cut appends a marker plus the nearest deadlines and critical
alerts/enabling tools. The `Available tools:` line is always computed from the
untrimmed ranked observation, so alert trimming cannot remove an enabling tool
from the text tool line.

Gaps:

- the notice trim keeps the **last 25 by id**, which can discard the actionable
  notices the observation cap deliberately prioritised;
- the final floor truncation is recorded only as `truncated: true`, not in
  `window.trimmedSections`, so the window does not report exactly what was cut;
- the per-run `transcript.json` the report/timeline tooling consumes is never
  produced by the runner, so the prompt's stage-8 evidence artifact does not
  exist (the store transcript is the real source).

Economic result: not assessed - the lens is prompt-window correctness.

## Findings summary

| id | severity | title |
|----|----------|-------|
| PB-01 | Medium | Notice trimming keeps the last 25 by id, undoing actionable-first selection |
| PB-02 | Medium | Final floor truncation is not reported in `window.trimmedSections` |
| PB-03 | Medium | `transcript.json` is consumed by report/timeline but never produced |
| PB-04 | Low | Critical tool-result preview is char-sliced and can cut retained deadlines |
| PB-05 | Low | The deadline-alert floor is capped at 8, so a 9th deadline alert can vanish |
| PB-06 | Info | Enabling-tool survival is stronger than it looks - the tool line uses the untrimmed observation |
| PB-07 | Info | A degraded 12k window is not silent - it is recorded in the day result and transcript |

Counts: 0 High, 3 Medium, 2 Low, 2 Info. Details and exact fixes in
[findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

| stage (prompt section 3) | document |
|---|---|
| 1 Tool exposure | [stage-01-tool-exposure.md](stage-01-tool-exposure.md) |
| 2 Window discovery | [stage-02-window-discovery.md](stage-02-window-discovery.md) |
| 3 Prompt assembly | [stage-03-prompt-assembly.md](stage-03-prompt-assembly.md) |
| 4 Overflow detection | [stage-04-overflow-detection.md](stage-04-overflow-detection.md) |
| 5 Trim steps | [stage-05-trim-steps.md](stage-05-trim-steps.md) |
| 6 Deadline survival | [stage-06-deadline-survival.md](stage-06-deadline-survival.md) |
| 7 Enabling-tool survival | [stage-07-enabling-tool-survival.md](stage-07-enabling-tool-survival.md) |
| 8 Evidence and settlement | [stage-08-evidence-and-settlement.md](stage-08-evidence-and-settlement.md) |

## Key design documents

- `lat.md/providers.md#Session loop`
- `lat.md/providers.md#Fidelity and perturbation`
- `lat.md/tools.md#Observations`
- `lat.md/providers.md#Agent observability`
- `README.md` (project root)
