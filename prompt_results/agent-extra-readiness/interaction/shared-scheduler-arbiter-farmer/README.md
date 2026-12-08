# Shared-scheduler arbiter farmer

Audit of one narrow slice: multi-enterprise work orders are prioritized without
starvation through the public tool surface and a 365-day season.

- Prompt: `prompts/extra-prompts/interaction/02-shared-scheduler-arbiter-farmer.md`
- Source: `src/farmbench`; design docs: non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`
- Fixed setup: seed 42, `realism_v1`, opening `standard diversified farm`, horizon 365 days
- Runtime: **not re-probed** (no dispatcher probe authorized)

## Overall verdict

**Partially functional** (enhanced verdict: Partially functional; original verdict -> enhanced verdict: Partially functional -> Partially functional, unchanged). The suspected seam does *not* hold: `sortWorkOrders`
already round-robins within a priority bucket, `selectNextQueuedOrder` has a
wait-age starvation override, and both are called by the live dispatch loop.
Two real gaps remain: preemption only ever displaces machine-bound orders
(never operator-only ones), and enterprise identity defaults to `fieldId`, so
fairness rotation is usually field rotation rather than enterprise rotation.

## Technical vs economic result

- Technical: priority sort, selection, starvation relief and dispatch are live
  and settle real progress; preemption is partially wired.
- Economic: the lens is fairness, not profitability. No profit claim is made.

## Stage index

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 Orientation | `stage-1-orientation.md` | Functional |
| 2 Plan intake | `stage-2-plan-intake.md` | Functional |
| 3 Priority sort | `stage-3-priority-sort.md` | Functional |
| 4 Preemption | `stage-4-preemption.md` | Partially functional |
| 5 Selection | `stage-5-selection.md` | Functional |
| 6 Dispatch loop | `stage-6-dispatch-loop.md` | Functional |
| 7 Starvation check | `stage-7-starvation-check.md` | Functional |
| 8 Evidence and settlement | `stage-8-evidence-settlement.md` | Partially functional |

Findings: `findings-and-fixes.md` (0 Critical, 0 High, 1 Medium, 3 Low).
Verification: `verification.md`.

## Enhancement pass

Re-verified against current source (`src/farmbench/engine/scheduler/`). Counts:
confirmed 1, corrected 2, invalidated 0, new 1. F02-1 and F02-2 remain true but
each carried one wrong detail (truck-bound orders already hold `machineId`; the
`diversification.ts:655` citation is `retire_enterprise` input parsing, not a
work-order stamp). F02-3 is confirmed. NEW-01 adds a Low preemption-churn defect.
No verdict change; no runtime was re-probed.
