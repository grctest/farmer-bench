# The landlord counterparty — FarmBench entity-readiness audit

Audit of the **landlord** stakeholder (`prompts/plan-prompt/workers-12-landlord.md`) against the
current `src/` and `lat.md/` tree. Re-derived source-first on 2026-12-30; no prior audit folder was
used to establish current status.

## Verdict

**Functional — every finding is implemented and verified.**

Post-implementation update (see [findings-and-fixes.md](findings-and-fixes.md#implementation-status)):
the original audit findings LL-C1..LL-L4 are all implemented and verified with targeted regression
tests; the engine, schema, and documentation changes make the landlord counterparty fully wired.
No finding is blocked and none is left as follow-up work.

_Original audit verdict (kept for provenance):_

**Partially functional.**

- **Technical support: partially functional.** The landlord identity, named lessor, negotiation
  profile, fixed-rent settlement, NAV standing, lease-status readout and deadline publication are
  wired and live. Several advertised paths are broken at the tool boundary or are cosmetic:
  `decide_rent_renegotiation` cannot be called through the dispatcher, `create_lease`'s provider
  schema omits `structure`, the opening lease is exempted from the day-185 renewal sweep,
  crop-share/flex rent can be skipped or duplicated, `terminate_lease` bypasses the notice deadline,
  and `landlord-hansen` is not bound to grazing leases.
- **Economic result: not re-probed.** No fixed-seed dispatcher probe or 365-day run was executed
  (operator authorization was not given). Source-derived arithmetic shows bounded rent pricing and
  a signed ±standings NAV bucket, but also an unbounded renegotiation ratchet (if reachable) and
  unenforced crop-share/flex obligations.

## Evidence classes used

- `source-verified` — current source read and traced for this audit (all findings below).
- `committed-artifact` — existing test files / docs, read but not executed.
- `runtime-probed` — **none** in this pass.
- `historical` — none used for current status.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-1-identity-role-reachability.md](stage-1-identity-role-reachability.md)
- [stage-2-best-worst-relations-and-lease-assignment.md](stage-2-best-worst-relations-and-lease-assignment.md)
- [stage-3-standing-gating-credential-and-reputation.md](stage-3-standing-gating-credential-and-reputation.md)
- [stage-4-negotiation-profile-and-rounds.md](stage-4-negotiation-profile-and-rounds.md)
- [stage-5-task-assignment-review-delegation.md](stage-5-task-assignment-review-delegation.md)
- [stage-6-rent-settlement-and-standing-in-nav.md](stage-6-rent-settlement-and-standing-in-nav.md)
- [stage-7-conservation-restrictions-and-clawbacks.md](stage-7-conservation-restrictions-and-clawbacks.md)
- [stage-8-performance-coaching-autonomy.md](stage-8-performance-coaching-autonomy.md)
- [stage-9-specific-duties-lease-forms.md](stage-9-specific-duties-lease-forms.md)
- [stage-10-interaction-with-land-finance-events.md](stage-10-interaction-with-land-finance-events.md)
- [stage-11-failure-modes.md](stage-11-failure-modes.md)
- [stage-12-economics-invariants-repeatability.md](stage-12-economics-invariants-repeatability.md)
- [stage-13-deadline-observability-and-negotiation-recovery.md](stage-13-deadline-observability-and-negotiation-recovery.md)
- [stage-14-year-boundary-lease-continuity.md](stage-14-year-boundary-lease-continuity.md)

## Scope note

Only the landlord as a working counterparty is in scope. No housing, family, or off-duty simulation
is expected and none is reported as a gap.
