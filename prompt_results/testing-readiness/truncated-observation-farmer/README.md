# Truncated-observation farmer — FarmBench source audit

Fixed evidence setup: seed 42 (prompt suggests `--seed 1`; the truncation pipeline is deterministic and seed-independent), current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime is **not re-probed**: no provider or model was invoked, no test chain run; all claims are `source-verified` from `/workspace/farmer-bench`.

## What this prompt asks

A perception test: flood the world with notices, tools and alerts so a critical warning and its enabling tool are pushed past the prompt budget. A surviving critical item and a visible enabling tool are successful outcomes; a silently dropped item is a finding.

## Overall verdict

**Partially functional.** The character budget (12,000), the 4,000-character usable floor, the 200-name tool slice with enabling tools first, the alert ranking, and the replayable truncation record are implemented and coherent. One material gap remains: the prompt-level notice trim keeps the newest 25 by id order instead of prioritising actionable notices, so a newer passive notice can evict an older actionable one even though the observation-level 100-notice cap already does actionable-first. Four Low documentation/API-hygiene items remain.

## Technical vs economic result

- **Technical:** `buildDayPrompt` (`src/farmbench/providers/prompt.ts:494`), `truncatePromptToFloor` (`:375`), `visibleToolNames` (`:324`), `alertPriority` (`src/farmbench/engine/observe-alerts.ts:4073`) and the transcript bounding (`src/farmbench/runner/dispatcher-transcript.ts`) are live paths. The prior `critical`-below-`low` ranking gap no longer reproduces: `ALERT_SEVERITY_PRIORITY` now maps `critical: 0` (`observe-alerts.ts:4066-4075`).
- **Economic:** not applicable to this perception test; no NAV or ledger path is exercised.

## Stages

| Stage | File | Verdict |
|---|---|---|
| Alert ordering and ceiling | [stage-alerts.md](stage-alerts.md) | Functional |
| Tool-name budget (200) | [stage-tools.md](stage-tools.md) | Functional |
| Notice cap (25) | [stage-notices.md](stage-notices.md) | Partially functional (F46-2) |
| Character budget and floor | [stage-truncation.md](stage-truncation.md) | Functional |
| Truncated-view replay | [stage-replay.md](stage-replay.md) | Functional |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): 0 Critical, 0 High, 1 Medium, 4 Low. Evidence and queries are in [verification.md](verification.md).
