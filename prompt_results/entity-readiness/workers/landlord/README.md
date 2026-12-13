# Landlord stakeholder readiness audit

Entity: the landlord counterparty behind leased land - the `landlord` reputation key and the named
lessor `landlord-hansen`, the `neg-landlord-standard` negotiation profile, the fixed/flex/
crop-share/grazing lease forms, notice and renewal dates, conservation restrictions and clawbacks,
rent renegotiation, standing in NAV, and year-boundary continuity. No home-life dimension.

**Overall verdict: Partially functional** (technical support). Economic result **not
demonstrated**.

- Technical support: **Partially functional.** The reputation key, named lessor, negotiation
  profile, notice/renewal deadline, missed-notice uplift, conservation clawback, rent
  renegotiation expiry and NAV standing are real and persisted. But the lease forms partially
  collapse (grazing is fixed rent on a crop field; crop-share has no persisted share), and the
  landlord's "decision" is made by the agent itself rather than simulated.
- Economic result: **Not demonstrated.** No fixed-seed 365-day lease cycle was run.

Fixed evidence setup: seed **42**, current ruleset, canonical `standard` opening, horizon
**365 days**. No runtime probe; every claim source-verified unless labelled otherwise.

Stages: [01](stage-01-identity-reachability.md) · [02](stage-02-relations-lease-assignment.md) ·
[03](stage-03-standing-credential-reputation.md) · [04](stage-04-negotiation-profile-rounds.md) ·
[05](stage-05-task-assignment-delegation.md) · [06](stage-06-rent-settlement-nav.md) ·
[07](stage-07-conservation-clawbacks.md) · [08](stage-08-performance-autonomy.md) ·
[09](stage-09-lease-forms.md) · [10](stage-10-land-finance-events.md) ·
[11](stage-11-failure-modes.md) · [12](stage-12-economics-invariants-repeatability.md) ·
[13](stage-13-deadline-observability-recovery.md) · [14](stage-14-year-boundary-continuity.md)

Also: [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

Finding counts: **0 Critical · 0 High · 2 Medium · 3 Low** (LL-01..LL-05).
