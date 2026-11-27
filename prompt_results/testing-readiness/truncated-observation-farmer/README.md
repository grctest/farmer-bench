# Testing-readiness audit — the truncated-observation farmer

## Scope and method

Analysis-only deliverable for `prompts/testing_prompts/46-truncated-observation-farmer.md`. Intended seed `1`; **no live model provider was invoked**. No source, test, config, golden artifact or `lat.md/` file was modified.

Grounding: all non-test `lat.md/*.md` docs plus root `README.md`; focus on [[lat.md/remediation-state.md#Agent observability]], [[lat.md/providers.md#Prompt module]], [[lat.md/tools.md#Observations]], [[lat.md/tool-domains.md#Result codes]] and [[lat.md/runner-internals.md#Turn transcripts]].

**Evidence label:** all findings are **source-verified**. **No runtime probe was executed** (filesystem `EIO` during the audit window); prompt-length and cap numbers below are the published constants and code paths, not measured outputs. `needs runtime confirmation` marks anything requiring a live render.

## Verdict table per perception path

| Path | Verdict | Basis |
|---|---|---|
| Alert ceiling | **GUARDED (severity-ranked)** | `MAX_PROMPT_ALERTS = 25`; `selectPromptAlerts` sorts by priority then id and dedups; `alertsDropped`/`criticalAlertsDropped` reported. |
| Tool budget | **GUARDED (200 names)** | `MAX_PROMPT_TOOL_NAMES = 200`; actionable enabling tools lead, then expansion, then tail. |
| Notice cap | **PARTIAL** | Prompt trims notices to the newest 25 (insertion order), not by severity as the prompt expects; docs explicitly say "newest 25". |
| Character floor | **GUARDED** | 12,000 default budget, 4,000 usable floor, `truncatePromptToFloor` retains 8 critical alerts + 5 deadlines with a marker. |
| Reachability | **PARTIAL** | Enabling tools are front-loaded and registration-checked, but a buried critical `lease_notice` deadline has `enablingTool: null`. |

## Summary

A buried high-severity item survives if it is severity-ranked and its enabling tool is registered/available. The real gaps are the notice cap's newest-first policy and deadlines that carry no enabling tool; neither is a silent drop of a critical alert, but both reduce actionable reachability.

## Document map

- [alert-ceiling.md](alert-ceiling.md)
- [tool-budget.md](tool-budget.md)
- [notice-cap.md](notice-cap.md)
- [character-floor.md](character-floor.md)
- [reachability.md](reachability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
