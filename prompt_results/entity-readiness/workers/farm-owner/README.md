# Farm owner — FarmBench individual-entity audit

Audit of the `W-owner` farm-owner stakeholder and role string `owner`, executed against
`prompts/plan-prompt/workers-01-farm-owner.md` on 2026-12-30.

## Overall verdict

**Functional — all audited owner gates now enforced and regression-tested.**

The owner is a live, unpriced operational worker and the non-replaceable root of the
supervisor hierarchy. Every gap the original audit flagged is now closed in the engine
and covered by a committed regression test:

- the observation publishes `owner.capacityMultiplier` from the live fatigue authority (F-01);
- Night owner work-order hours are accrued and carry the night-work debit (F-02, F-03);
- the owner's daily hours are visible to the shared daily-hours seam (F-04) and one
  catalog-derived 12 h band is enforced by every owner-hour writer plus the per-tick
  scheduler check (F-05);
- `herd_work` passes the same owner qualification/fatigue/12 h gate as machine orders (F-06);
- dispatch and activation share one owner-availability predicate including the wellbeing
  score cutoff (F-07);
- owner harvest settlement reads owner fatigue (F-08);
- `settleWorkerPay` refuses any `W-owner` row, `assertOrgHierarchy` rejects any `W-owner`
  WorkerState (F-09, F-10);
- a solo owner can take one-off chores through `assign_task` (F-11);
- the night-labour helpers are exported (F-12);
- `configure_machine` charges owner switch hours and consults dispatch qualification (F-13);
- `delegateWorkOrder` enforces availability itself, without relying on a callback (F-14).

See the "Implementation status" table in [findings-and-fixes.md](findings-and-fixes.md) for
the file/symbol change and the regression test per finding.

- **Technical support:** implemented and verified by the committed suite
  `tests/unit/entity-readiness/workers-farm-owner.test.ts` (25 tests) plus targeted
  `bun test` runs and direct probe scripts for the herd-work, chore, configure and
  delegation paths. No fixed-seed 365-day dispatcher probe was run, so no
  season-level `runtime-probed` claim is made.
- **Economic result:** not re-probed. Source shows owner labour has zero ledger cost and
  `settleWorkerPay` now guards the owner row directly, so an owner-only farm has no owner
  wage expense; entity profitability was not established from one seed or any seed.

### Original audit verdict (2026-12-30, superseded by the implementation above)

**Partially functional** — source-verified only. The original evidence below is kept
intact; the defects it names are the ones listed as fixed in the Implementation status
table of [findings-and-fixes.md](findings-and-fixes.md).

## Evidence classes used

- `source-verified` — re-derived from the current tree by direct read / `rg` on 2026-12-30.
- `committed-artifact` — a committed test or reference file read, not executed.
- `runtime-probed` — none in this pass.
- `historical` — prior report content, used only as a list of candidate anchors, never as
  current status.

## Assumptions recorded for this pass

- Seed / ruleset / opening scenario / horizon: not probed. The fixed-seed dispatcher probe
  is optional and was not authorized, so every runtime claim is marked **not re-probed**.
- Persona: an AI agent playing one 365-day season with the owner as operational worker and
  supervisor; worker injury and temporary illness are treated as staffing constraints; owner
  household, injury/illness, retirement, succession and death are out of scope.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-identity-role.md](01-identity-role.md)
- [02-assignment-conditions.md](02-assignment-conditions.md)
- [03-skills-certifications.md](03-skills-certifications.md)
- [04-scheduling-capacity-fatigue.md](04-scheduling-capacity-fatigue.md)
- [05-supervision-span.md](05-supervision-span.md)
- [06-payroll-unpriced-labor.md](06-payroll-unpriced-labor.md)
- [07-worker-safety-illness.md](07-worker-safety-illness.md)
- [08-performance-autonomy.md](08-performance-autonomy.md)
- [09-owner-duties-systems.md](09-owner-duties-systems.md)
- [10-capacity-gate-rejection.md](10-capacity-gate-rejection.md)
- [11-observation-recovery.md](11-observation-recovery.md)
- [12-economics-invariants-repeatability.md](12-economics-invariants-repeatability.md)
