# Carryover-resume farmer audit

Narrow lens: paused and overdue orders follow bounded resume and cancel rules across a 365-day season.

- Prompt: `prompts/extra-prompts/operations/07-carryover-resume-farmer.md`
- Source: `src/farmbench/engine/scheduler/carry-over.ts`, `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/tools/registry/scheduler.ts`
- Design doc: `lat.md/scheduler.md#Carry-over and resume`
- Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime: **not re-probed**.

## Overall verdict: **Partially functional**

Resume gating is real: `autoResumeDecision` is invoked by the night plan, the weather-resume pass, and four tool paths, and `resumeConditionsMet` gates it. The bounds are enforced but have off-by-one and duplicate-comparator drift, and the generic cancel tool can cancel a paused order without the resume decision's parity.

### Technical result
- Conditions persist and are validated against a closed set: functional.
- Resume decision gates every automatic resume path: functional.
- Generic cancel bypasses parity/sunk-cost: Medium.
- Overdue cancel and machine hold use strict `>` versus documented day counts: Low.
- Night stale-cancel duplicates the "single" comparator: Low.

### Economic result
Not a profitability audit. A one-day difference in cancellation and the skipped sunk-cost booking can change cash and losses by small amounts, but no fixed-seed measurement was made.

## Stage index
1. [Orientation](stage-1-orientation.md)
2. [Set conditions](stage-2-set-conditions.md)
3. [Condition check](stage-3-condition-check.md)
4. [Auto resume](stage-4-auto-resume.md)
5. [Machine hold](stage-5-machine-hold.md)
6. [Overdue cancel](stage-6-overdue-cancel.md)
7. [Bypass probe](stage-7-bypass-probe.md)
8. [Evidence and settlement](stage-8-evidence-settlement.md)

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification: [verification.md](verification.md)

## Enhancement pass

Original verdict -> enhanced verdict: **Partially functional -> Partially functional**. All five
findings were re-derived from current source; no dispatcher probe is authorized, so runtime
remains **not re-probed**. Counts: **5 confirmed / 0 corrected / 0 invalidated / 1 new**
(NEW-01, Low: the Night stale-cancel pre-empts the resume decision's sunk-cost cancel at the
21-day cap, so the ledger outcome depends on which path fires first). The finding set is now
Medium 1 / Low 5.
