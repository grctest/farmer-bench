# Smoke, lightning and the consolidated work window - agentic readiness audit

Fresh source-only audit of the smoke/lightning work-window gate against current `src/farmbench`,
for prompt `prompts/environmental-prompts/18-smoke-lightning-work-window-farmer.md`.

**Verdict: PASS WITH RESIDUALS.** The work window is a real, seeded, night-cached verdict: smoke
and lightning come from the isolated `weather.ops` stream, `assessWorkWindow` produces separate
spray/harvest/outdoor assessments, the public `manage_work_windows` tool reads them, field-work
booking and scheduler dispatch refuse a closed window, and paused orders hold with an enabling
tool and a restart delay before auto-resuming. The residuals are an uncalibrated uniform smoke draw,
a public read whose spray verdict ignores field trafficability, and a reference lens that is a
synthetic yield patch rather than a window experiment.

Runtime behavior was **not re-probed**: no app, dispatcher probe, test suite or model provider was
run. Claims are **source-verified** (`file#symbol`, with line numbers) or **committed-artifact**
(`docs/reference/scripted-year-baseline.json`).

## Stage documents

| Stage | Document | Result |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Window verdicts and alerts published; tool omits raw flags and cached day |
| 2. Window computation | [02-window-computation.md](02-window-computation.md) | Real consolidated verdict from seeded flags + trafficability |
| 3. Smoke gating | [03-smoke-gating.md](03-smoke-gating.md) | Blocks spray/outdoor; uniform draw makes closures common |
| 4. Lightning gating | [04-lightning-gating.md](04-lightning-gating.md) | Independent seeded draw; closes every class |
| 5. Night advance | [05-night-advance.md](05-night-advance.md) | Day+1 cache advances in the Night pass |
| 6. Scheduling response | [06-scheduling-response.md](06-scheduling-response.md) | Hold/resume with enabling tool and restart delay |
| 7. Profit | [07-profit.md](07-profit.md) | Delay costs are real; lens is a proxy |

Cross-cutting: [findings-and-fixes.md](findings-and-fixes.md).

## Finding counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 3 |
| Low | 4 |

## What changed since the matching audit

The matching audit reported 0 High, 2 Medium and 3 Low (P18-M1, P18-M2, P18-L1..L3) and noted that
the stale "work windows close only outdoor" item was resolved for harvest. This pass confirms
harvest has its own verdict (`assessWorkWindow`, `work-windows.ts:189-303`), keeps P18-M1 and
P18-L1..L3, and downgrades P18-M2 to Low: the tool is phase `M/A/E`, and in those phases the cached
day matches the clock, so the unlabeled cached day is only observable at Night.

The prompt's remaining High caveat - "`workWindowGateForOrder` exists but `createWorkOrder` still
maps only spray/harvest, and `restartDelayHours` has no consumer" - does not reproduce as stated.
`workWindowOperationForOrder` maps spray->spray, harvest->harvest and everything else to the
conservative outdoor verdict (`work-windows.ts:331-338`), `workWindowGateForOrder` is called by
work-order creation and dispatch (`registry-work-orders.ts:653-665`, `scheduler/index.ts:623-633`),
and `restartDelayHours` is consumed by `autoResumeDecision` to set `resumeAfterTick`
(`scheduler/carry-over.ts:696-720`).

New findings this pass: P18-M3 (public spray read ignores field trafficability) and P18-M4 (the
work-window reference lens is a synthetic yield patch).
