# Truncated-observation farmer — audit index

Perception audit of the prompt truncation pipeline for the FarmBench agent.
Fixed setup: seed 42, current ruleset, opening scenario "standard diversified
farm", horizon 365 days. Runtime is **not re-probed** (no provider/model
invoked, no test chain run).

## Overall verdict

**Partially functional.** The truncation floor, dropped-critical bookkeeping,
tool-name budget and read-only observability projection are implemented and
internally consistent. However, the severity ranking that every cap relies on
ranks `critical` alerts *below* `low`, so the "highest-severity alerts survive"
guarantee fails for exactly the severity tier this test targets.

## Technical vs economic result

- **Technical:** the prompt window report and observation ordering are live
  code paths (`buildDayPrompt`, `truncatePromptToFloor`, `selectPromptAlerts`,
  `visibleToolNames`). One High-severity ordering defect (F46-1) and one Medium
  notice-cap defect (F46-2) were verified by source reading.
- **Economic:** not applicable to this perception test; no NAV or ledger path is
  exercised. No economic claim is made.

## Stages

| Stage | File | Verdict |
|---|---|---|
| Alert ordering & ceiling | [stage-alerts.md](stage-alerts.md) | Partially functional (F46-1) |
| Tool-name budget (200) | [stage-tools.md](stage-tools.md) | Fully functional (F46-1 spillover) |
| Notice cap (25) | [stage-notices.md](stage-notices.md) | Partially functional (F46-2) |
| Character budget & floor | [stage-truncation.md](stage-truncation.md) | Fully functional |
| Truncated-view replay | [stage-replay.md](stage-replay.md) | Fully functional |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): 1 High, 1 Medium, 4 Low.

## Evidence

See [verification.md](verification.md) for rg queries, what was and was not
verified, and the evidence classes used.
