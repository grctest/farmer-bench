# Farm owner — FarmBench individual-entity audit

Audit of the `W-owner` farm-owner stakeholder and role string `owner`, executed against
`prompts/plan-prompt/workers-01-farm-owner.md` on 2026-12-30.

## Overall verdict

**Partially functional** — source-verified only.

The owner is a live, unpriced operational worker and the non-replaceable root of the
supervisor hierarchy. The work-order, capacity, fatigue, delegation, payroll and
observation paths are largely present, but several advertised owner gates are partial or
split: the observation omits the declared `capacityMultiplier`; Night owner hours are not
accrued; the daily cap is split across five different limits; `herd_work` bypasses owner
qualification and the 12 h band; owner harvest settlement uses a neutral skill factor;
and a zero-hire farm has no one-off chore path.

- **Technical support:** source-verified partial. No fixed-seed public-dispatcher probe was
  run (no operator authorization), so no `runtime-probed` claim is made.
- **Economic result:** not re-probed. Source shows owner labour has zero ledger cost and
  `pay_payroll`/`settleWorkerPay` post no wage for the owner, so an owner-only farm has no
  owner wage expense; entity profitability was not established from one seed or any seed.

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
