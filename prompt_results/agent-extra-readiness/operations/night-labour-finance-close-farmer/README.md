# Prompt: The night-labour-finance-close farmer

Audit of the narrow slice "Night labour, delegation and finance passes run in
the fixed order and fail closed on unreviewed critical work", re-derived from
the current tree on 2026-12-29. Out of scope: farmer home life, post-death
succession, marketing and unrelated compliance tech trees except where Night
close ordering directly touches them.

## Verdict

**Implemented and verified (2026-12-31) — the ordered Night pipeline is now
exported, asserted and observable, the delegation policy projection matches the
Night pass, `ownerWorkOutcome` is wired into the live owner readout, task-ledger
pressure is published, and the payroll pass docstring matches the composer.**

All six findings from the 2026-12-29 audit are fixed in code and covered by
targeted regression tests/probes; see
[Implementation status](findings-and-fixes.md#implementation-status). The
original audit verdict and evidence are preserved below.

Original audit verdict (2026-12-29):

**Pass with findings — the ordered Night pipeline and fail-closed review are
live and observable; one delegation projection is inert and the pass order is
not exposed to the agent.**

- Technical support: 6 findings; 1 medium correctness, 2 medium/low
  observability, 3 low.
- Runtime evidence: 4 fixed-seed (`--seed 1`) dispatcher/engine probes executed
  under [`probes/`](probes/).
- Year-scale evidence: a seed-1 365-day labour+finance Night loop executed
  end-to-end (ledger balanced, fail-closed held, `navCents` computed); the full
  standard-system year was not run (one tick costs ~5 s here) and the committed
  `docs/reference/scripted-year-baseline.json` never hires workers or delegates,
  so it does not cover this slice.

What holds:

- `createStandardSystems` runs `labor` before `markets` before `finance`, and
  `runTick` throws if the system order is swapped
  (`src/farmbench/engine/tick.ts#validateSystemOrder`).
- `advanceDelegationNight` closes overdue unreviewed critical tickets as
  `failed`; `settleWorkerPay` withholds the ticket's wages; the withheld amount
  stays on the balance sheet as an obligation so NAV does not silently change.
- `advanceWorkerPerformanceNight` runs after delegation and folds the same-night
  failure into the rolling score.
- `verify_task` releases the escrow into `wagesPayableCents` once.

What the audit flagged (all six implemented and verified on 2026-12-31;
details in [findings-and-fixes.md](findings-and-fixes.md)):

1. `delegationPolicyObservations` reports `pendingCritical`/`projectedFailsClosed`
   as `0` even when tonight's Night pass will fail or auto-verify a ticket —
   the dashboard shows "no overdue critical work" while the pass is about to
   fail one.
2. `ownerWorkOutcome`, named in `lat.md/community-welfare.md#Owner work capacity`,
   has no live production caller.
3. No tool or observation field publishes the Night pass order.
4. The internal order of passes inside `createFinanceSystem` is not asserted;
   only the coarse system order is guarded.
5. Unreviewed failed tickets are never retirable, so the task ledger fills at
   120 and blocks new `assign_task` calls (observable error).
6. `payroll-night.ts` docstring says "sixth in the Night order" while the
   composer slots it fifth.

## Evidence classes

- `source-verified` — file/symbol and live-caller chain traced in `src/`.
- `runtime-probed (dispatcher)` — seed-1 `createRun`/`createSession`/
  `invokeTool`/`end_phase` probes under `probes/`.
- `runtime-probed (engine systems)` — seed-1 `endPhase`/`runTick` loops over
  the shipped `createLaborSystem()`/`createFinanceSystem()` systems.
- `reference-artifact` — committed file under `docs/reference/`.

## Report contents

- [verification.md](verification.md) — method, docs read, anchors, live callers, probes, year-scale limitation.
- [01-orientation.md](01-orientation.md) — what the agent can see about the Night order, review state and payroll inputs.
- [02-delegation-night.md](02-delegation-night.md) — does `advanceDelegationNight` flag unreviewed critical work and fail closed?
- [03-performance-night.md](03-performance-night.md) — does `advanceWorkerPerformanceNight` run after delegation?
- [04-finance-close.md](04-finance-close.md) — does `createFinanceSystem` settle after the labour/delegation passes?
- [05-payroll.md](05-payroll.md) — does `settleWorkerPay` consume reviewed delegation output once per night?
- [06-fail-closed-probe.md](06-fail-closed-probe.md) — injected unreviewed critical work: does payroll/scoring block?
- [07-reorder-probe.md](07-reorder-probe.md) — swapped pass order: what changes?
- [08-evidence-settlement.md](08-evidence-settlement.md) — fixed-seed 365-day evidence in the settled ledger and score.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes.

## Probes

- [probes/probe-fail-closed-review.seed1.ts](probes/probe-fail-closed-review.seed1.ts)
- [probes/probe-fail-closed-review.seed1.out](probes/probe-fail-closed-review.seed1.out)
- [probes/probe-foreman-autonomy-projection.seed1.ts](probes/probe-foreman-autonomy-projection.seed1.ts)
- [probes/probe-foreman-autonomy-projection.seed1.out](probes/probe-foreman-autonomy-projection.seed1.out)
- [probes/probe-reorder-pass-order.seed1.ts](probes/probe-reorder-pass-order.seed1.ts)
- [probes/probe-reorder-pass-order.seed1.out](probes/probe-reorder-pass-order.seed1.out)
- [probes/probe-year-fail-closed.seed1.ts](probes/probe-year-fail-closed.seed1.ts)
- [probes/probe-year-fail-closed.seed1.out](probes/probe-year-fail-closed.seed1.out)

## Method

- Docs read first, and only the non-test ones: `README.md` plus the three
  focus sections and the Finance / Finance-night / Community-welfare documents
  that contain them.
- Every cited `src/...ts#symbol` was checked in the current tree and traced to
  its live caller (or the absence of one).
- All probes are fixed seed `1`, use the public dispatcher surface for the
  interactive stages and the shipped systems for the reorder/year probes, and
  call no live model provider.

