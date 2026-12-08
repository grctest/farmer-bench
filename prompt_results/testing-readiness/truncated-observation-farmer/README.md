# Truncated-observation farmer — audit index

Perception audit of the prompt truncation pipeline for the FarmBench agent.
Fixed setup: seed 42, current ruleset, opening scenario "standard diversified
farm", horizon 365 days. Runtime is **not re-probed** (no provider/model
invoked, no test chain run).

## Overall verdict

**Partially functional -> Partially functional (unchanged label; reason
narrowed).**

Original verdict: "The truncation floor, dropped-critical bookkeeping, tool-name
budget and read-only observability projection are implemented and internally
consistent. However, the severity ranking that every cap relies on ranks
`critical` alerts *below* `low`, so the 'highest-severity alerts survive'
guarantee fails for exactly the severity tier this test targets."

Enhanced verdict: the truncation floor, dropped-critical bookkeeping, tool-name
budget and observability projection are still implemented and consistent. F46-1
was re-graded High -> Low in the enhancement pass: `AlertObservation` carries
only `low|medium|high`, and zone `critical` alerts are mapped to `high` before
ranking (`zone-observation.ts:41-51`), so the ranking gap is latent, not
reachable. The prompt notice cap (F46-2, Medium) remains the only material
defect.

Enhancement pass counts: confirmed 4, corrected 2, invalidated 0, new 0.

## Technical vs economic result

- **Technical:** the prompt window report and observation ordering are live
  code paths (`buildDayPrompt`, `truncatePromptToFloor`, `selectPromptAlerts`,
  `visibleToolNames`). One Medium notice-cap defect (F46-2) plus Low-severity
  ranking/reference/API hygiene items were verified by source reading.
- **Economic:** not applicable to this perception test; no NAV or ledger path is
  exercised. No economic claim is made.

## Stages

| Stage | File | Verdict |
|---|---|---|
| Alert ordering & ceiling | [stage-alerts.md](stage-alerts.md) | Functional for current severities (latent F46-1, Low) |
| Tool-name budget (200) | [stage-tools.md](stage-tools.md) | Fully functional (F46-1 spillover is latent) |
| Notice cap (25) | [stage-notices.md](stage-notices.md) | Partially functional (F46-2) |
| Character budget & floor | [stage-truncation.md](stage-truncation.md) | Fully functional |
| Truncated-view replay | [stage-replay.md](stage-replay.md) | Fully functional |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): 0 High, 1 Medium, 5 Low
(F46-1 re-graded High -> Low in the enhancement pass).

## Evidence

See [verification.md](verification.md) for rg queries, what was and was not
verified, and the evidence classes used.
