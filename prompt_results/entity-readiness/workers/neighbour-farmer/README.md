# Hansen Family Farm neighbour readiness audit

Entity: `neighbour-hansen` ("Hansen Family Farm", kind farm, 160 acres, corn, 0.8 km north,
standing 50) and its distinct NPC competitor `npc-hansen` (640 acres, NAV 420000000 c,
corn/soybean/winter_wheat, 3 crew, 6 machines, 35% contractor capacity, conservative). Scope:
standing, trade terms, complaints and drift, equipment lend/borrow, donation, shared elevator
slots, and year-boundary durability. The relationship has no home-life component.

**Overall verdict: Partially functional** (technical support). Economic result **not
demonstrated**.

- Technical support: **Partially functional.** Identity, standing bands, standing-derived trade
  prices, complaint-driven standing loss, NPC elevator-slot competition and reputation mirroring
  are real and persisted. But there is no pre-spray neighbour-notification gate, the 30 m water
  setback is a readout only, and equipment lend/borrow moves cash and records without moving
  machine capacity.
- Economic result: **Not demonstrated.** No fixed-seed 365-day relationship run was performed.

Fixed evidence setup: seed **42**, current ruleset, canonical `standard` opening, horizon
**365 days**. No runtime probe; every claim source-verified unless labelled otherwise.

Stages: [01](stage-01-identity-reachability.md) · [02](stage-02-best-worst-relations.md) ·
[03](stage-03-standing-credential-reputation.md) · [04](stage-04-shared-capacity-elevator.md) ·
[05](stage-05-trade-assignment-delegation.md) · [06](stage-06-prices-terms-settlement.md) ·
[07](stage-07-safety-complaints.md) · [08](stage-08-performance-autonomy.md) ·
[09](stage-09-trade-lend-borrow-donate.md) · [10](stage-10-elevator-buyer-coop.md) ·
[11](stage-11-failure-modes.md) · [12](stage-12-economics-invariants-repeatability.md) ·
[13](stage-13-event-driven-durability.md)

Also: [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

Finding counts: **0 Critical · 0 High · 2 Medium · 4 Low** (NF-01..NF-06).
