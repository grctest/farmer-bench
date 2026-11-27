# 07 — Resume probe

## Question
Repair the machine and reactivate; does a still-in-TTL order resume as documented?

## Documented intent
Docs: repaired-machine operator pause is the one operator pause that may auto-resume, still obeying TTL/window/gates.

## Source-verified trace
`scheduler/index.ts`:1472-1546 handles `paused_operator` + `pausedReason==='machine breakdown'`; requires serviceable machine, qualified free operator, then `autoResumeDecision(..., allowOperatorResume:true)` at :1526. `activate_work_order` (`registry/scheduler.ts`:347-380) applies the same decision to manual reactivation.

## Runtime probe
Not probed (no breakdown/repair session built).

## Verdict
**WORKS (source-verified, not probed)** — bounded resume is gated by the decision in both automatic and manual paths; no runtime confirmation is claimed.

## Finding and fix
Add a `--seed 1` breakdown→repair→reactivate dispatcher probe.

**Fix:** Low
