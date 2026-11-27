# Stage 6 — Resume decision

**Design claim.** The prompt asks whether a scheduler tool calls `autoResumeDecision` and passes a monotonic day, not a crop-year day. `lat.md/scheduler.md#Carry-over and resume` describes `autoResumeDecision` as the re-validation state machine.

**Source-verified live callers.**
- `tools/registry/scheduler.ts#resumeContextFor` (`:1402-1420`) explicitly documents "currentDay remains a crop-year day with an explicit year index so the pause TTL and window checks use absolute run days" and returns `currentDay: state.clock.day`, `currentYearIndex: state.clock.yearIndex`, `windowOpen: resumeWindowOpen(order, state.clock.day, state.clock.yearIndex)` (`:1408-1410`), plus engine-derived `observed`/`workWindow`.
- This context is passed to `autoResumeDecision` in three registered tools: `activate_work_order` (`:347-350`), the auto-resume read/plan tool (`:1105-1108`), and the manual resume tool (`:1245-1248`).
- Engine Night path: `engine/scheduler/index.ts#autoResumePlan` at `:2004-2021` passes `currentDay: completedClock.day, currentYearIndex: completedClock.yearIndex`, `windowOpen: resumeWindowOpen(..., yearIndex)`.
- Inside `autoResumeDecision` (`carry-over.ts:502-590`), `pausedDays(order, currentDay, currentYearIndex)` (`:513-517`) and `isPastAutoCancelThreshold(days)` (`:519`) drive cancellation before any resume; operator pauses hold unless `allowOperatorResume` (`:555-564`).

**What works.** `autoResumeDecision` is **not** orphaned — it has four distinct live caller sites, and every one supplies the absolute-day inputs. Bounded caps are honored across the boundary. The suspected seam in the prompt ("probe whether those callers pass an absolute or crop-year day") resolves to: they pass both the crop-year day and the year index, and the helper converts to absolute days.

**What is broken/missing.** `resumeContextFor` sets `operatorAvailable: true` and `allowOperatorResume: true` for manual tool calls (`:1411-1414`), which intentionally relaxes the Night path's operator gate; an agent can therefore resume an operator-paused order that the Night auto-resume would hold. This is documented in the comment but not surfaced in the tool result beyond `decision.code`. No runtime probe run.

**Fix.** Add a `source: 'manual'|'night'` field to the decision data so the agent can see which gate policy applied, and cover the manual operator-resume path in a fixed-seed test.

**Evidence class:** source-verified. No runtime probe run.
