# Solo do-it-yourself farmer (no employees) — agentic readiness audit

Narrow-strategy audit of FarmBench for an AI agent that runs the whole farm alone, never hires, never uses `assign_task`, and deliberately ignores `crewHint` suggestions to `hire_worker`, over a 365-day season.

## Overall verdict

**Partially functional** (original verdict -> enhanced verdict: Partially functional -> Partially functional).

- **Technical support:** Owner-only capacity is genuinely derived, not faked: `capacityResourcesForState` sets crew to `1 + employed` (`engine/scheduler/capacity.ts:331-372`), `phaseCapacity` multiplies owner hours by the fatigue multiplier (`:446-477`), and `autoResumeDecision` never auto-resumes an operator pause (`engine/scheduler/carry-over.ts:714-723`). Two localized capacity-readout inconsistencies remain (SOLO-A, SOLO-B), and the full solo year was not executed.
- **Economic viability:** **Not verifiable.** No fixed-seed no-hire margin exists (historically SOLO-01); the dated mixed-enterprise reference is not persona evidence. Runtime is **not re-probed**.
- **Enhancement pass:** 2 confirmed, 1 corrected, 0 invalidated, 0 new. The verdict is unchanged.

## Index

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | `stage-01-orientation.md` | Partially functional |
| 2 Acquisition | `stage-02-acquisition.md` | Partially functional |
| 3 Work execution | `stage-03-work-execution.md` | Partially functional |
| 4 Daily life loop | `stage-04-daily-life-loop.md` | Partially functional |
| 5 Rest and resume | `stage-05-rest-resume.md` | Partially functional |
| 6 Production and sale | `stage-06-production-sale.md` | Partially functional |
| 7 Profit | `stage-07-profit.md` | Not verifiable |

Findings: `findings-and-fixes.md`. Verification record: `verification.md`.

## Fixed evidence setup

Seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days. Runtime "not re-probed".
