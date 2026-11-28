# Stage 6 — Resume decision

Does a scheduler tool call `autoResumeDecision` with a monotonic day?

**What works (`source-verified`).** `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` (`:502+`) has **five live callers**, not orphaned: `src/farmbench/engine/scheduler/index.ts:1445,1526` and `src/farmbench/tools/registry/scheduler.ts:354,1112,1252`. The tool callers pass `state.clock.yearIndex`/`clock.day`, so the decision uses absolute run days. `lat.md/scheduler.md#Carry-over and resume` describes the resume path.

**What is broken/missing (`source-verified`).** `resumeContextFor` sets `allowOperatorResume: true` and `operatorAvailable: true` for tool calls (in `tools/registry/scheduler.ts`), unlike the Night path, and no `source` field distinguishes tool-driven from Night-driven decisions (F4). The decision telemetry is not in `Observation` (F1).

**Fix.** Include `{source, allowOperatorResume}` in the decision data and expose resume telemetry in `Observation`. See F1/F4 in `findings-and-fixes.md`.
