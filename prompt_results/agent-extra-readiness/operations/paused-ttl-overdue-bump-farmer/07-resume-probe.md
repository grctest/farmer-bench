# 07 — Resume probe

## Question
Repair the machine and reactivate; does a still-in-TTL order resume as documented?

## Documented intent
`lat.md/scheduler.md:53`: a repaired-machine operator pause may auto-resume, still obeying TTL/window/gates.

## Source-verified trace
`src/farmbench/engine/scheduler/index.ts:1472-1546` handles `paused_operator` + `pausedReason === 'machine breakdown'`: requires a serviceable machine and qualified free operator, then calls `autoResumeDecision(..., allowOperatorResume:true)` at `:1526`. Manual reactivation via `registry/scheduler.ts#activate_work_order:354-380` applies the same decision. `autoResumeDecision` re-checks TTL first (`:519`), so a still-in-TTL order can resume while one past TTL cancels.

## Runtime probe
Not probed: no breakdown→repair→reactivate session was built this run (`pause_work_order` returned `HARNESS_ERROR` in the shared harness).

## Verdict
**WORKS (source-verified, not probed).** Bounded resume is gated by the decision on both automatic and manual paths.

## Fix
Add a `--seed 1` breakdown→repair→reactivate dispatcher probe.

**Evidence:** source-verified (`scheduler/index.ts:1472-1546`, `registry/scheduler.ts:354-380`, `carry-over.ts#autoResumeDecision:502-590`).
