# Neighbour farmer — agentic readiness audit (index)

**Overall verdict: Partially functional.** Technical support: Partially functional/strong — catalogue, standing terms, trade/complaint/donation and unified NPC queue are live; dynamic reputation keys and probe remain. Economic result: Not established — source-only; no fixed-seed 365-day run.

All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Stage documents

| Stage | Topic | Verdict |
|---|---|---|
| 1 | Identity Role And Reachability | Functional |
| 2 | Best And Worst Relations And Assignment Of Trades | Functional |
| 3 | Standing As The Gating Credential And Reputation | Functional |
| 4 | Shared Capacity Elevator Slots And Fatigue Of Capacity | Functional |
| 5 | Task Assignment Review And Delegation Of Trades | Functional |
| 6 | Payroll Analogue: Prices Terms And Settlement | Functional |
| 7 | Safety Complaints And Health Of The Relationship | Functional |
| 8 | Performance Coaching And Autonomy | Partially functional |
| 9 | Specific Duties: Trade Lend Borrow And Donation | Functional |
| 10 | Interaction With The Elevator Buyer And Co Op | Partially functional |
| 11 | Failure Modes | Partially functional |
| 12 | Economics Invariants And Repeatability | Not verifiable beyond source |
| 13 | Event Driven Durability Of The Relationship | Partially functional |

## Supporting documents
- `findings-and-fixes.md` — severity-ranked findings with exact fixes and positive/negative regression scenarios.
- `verification.md` — method, evidence classes, probe configuration and resolved/stale citations.

## Top findings

1. NF-04 (High) — No fixed-seed 365-day public-dispatcher run was authorized. Technical support for a full season and entity-level profitability are not runtime-probed; committed reference artifacts
2. NF-01 (Low) — Shared elevator slots are no longer merely provisional: `unifiedElevatorQueueBu` and `unifiedQueueIdleCostCents` combine farm bookings with NPC arena slots and are consumed by a pu
3. NF-02 (Low) — Standing-derived terms are now implemented and published rather than a bare provisional multiplier: `communityTermsMultiplier` is a bounded formula, exposed as `termsMultiplier` in
