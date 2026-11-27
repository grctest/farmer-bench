# Neighbour-farmer audit — FarmBench individual-entity readiness

Persona: `neighbour-hansen` ("Hansen Family Farm", the adjacent working neighbour) and its distinct NPC farm `npc-hansen`. This audit asks whether that one working relationship and neighbouring farm are simulated end to end through the public tool surface over a 365-day season. Home life, family, housing and off-duty time are explicitly out of scope.

## Verdicts

- **Overall: Partially functional.**
- **Technical support: Partially functional.** The neighbour identity, standing band, trade, complaint, donate and observation loops are wired to real persisted state and balanced ledger postings, but several advertised mechanics are missing, inert or exploitable (cash mint, fractional-inventory invariant crash, no machine transfer, NPC farm absent from standard runs).
- **Economic viability: Not verifiable from a source-only audit.** No dispatcher probe was authorized or run. Standing bands are source-verified (±5% price/terms), but one seed or the scripted reference does not establish neighbour profitability, and a caller-controlled cash mint makes economic claims unreliable until fixed.

## Audit posture

- Source-first: findings were formed from current `src/` before consulting prior audits. Prior reports were not used to establish status.
- **Seed 1 / ruleset `standard` / default opening scenario / horizon 365 days (1 crop year)** is the fixed lens for any arithmetic or reachability claim.
- **Runtime: not re-probed.** No `bun test`, no full check chain, no live provider, no dispatcher probes. All claims are `source-verified`, `committed-artifact`, or `historical`; none assert runtime success.
- Scope guardrail: neighbours/workers are working capacity; the absence of a home-life component is by design, not a gap.

## Stage documents

| Stage | File | Stage verdict |
|---|---|---|
| 1 Identity, role, reachability | `stage-1-identity-role-reachability.md` | Fully functional (relationship side) / Not functional (NPC in standard runs) |
| 2 Best/worst relations, trade assignment | `stage-2-relations-and-trades.md` | Partially functional |
| 3 Standing as gating credential, reputation | `stage-3-standing-and-reputation.md` | Partially functional |
| 4 Shared capacity, elevator slots, fatigue | `stage-4-shared-capacity-elevator.md` | Partially functional |
| 5 Task assignment, review, delegation | `stage-5-trade-validation-and-lend-borrow.md` | Partially functional |
| 6 Payroll analogue: prices, terms, settlement | `stage-6-prices-terms-settlement.md` | Partially functional |
| 7 Safety, complaints, relationship health | `stage-7-complaints-and-drift.md` | Partially functional |
| 8 Performance, coaching, autonomy | `stage-8-performance-and-repair.md` | Partially functional |
| 9 Duties: trade, lend/borrow, donation | `stage-9-specific-duties.md` | Partially functional |
| 10 Elevator, buyer, co-op interaction | `stage-10-elevator-buyer-coop.md` | Partially functional |
| 11 Failure modes | `stage-11-failure-modes.md` | Partially functional |
| 12 Economics, invariants, repeatability | `stage-12-economics-invariants-repeatability.md` | Partially functional / economics not verifiable |
| 13 Event-driven durability | `stage-13-event-durability.md` | Partially functional |

## Supporting documents

- `findings-and-fixes.md` — ranked findings (Critical/High/Medium/Low), exact file/symbol fixes, positive and negative regression scenarios.
- `verification.md` — evidence-class ledger, gate-by-gate summary, and explicit statement of what was and was not probed.

## Finding index (severity)

| ID | Severity | Title |
|---|---|---|
| NF-01 | Critical | `share_equipment` lend mints caller-chosen cash through `feeCents` |
| NF-02 | High | Fractional `quantity` in `trade_with_neighbour`/`donate` breaks the inventory safe-integer invariant on the next tick |
| NF-03 | High | `npc-hansen` is not seeded in standard runs (competitor arena is opt-in) |
| NF-04 | High | `share_equipment` never moves a machine; no return obligation or condition state |
| NF-05 | High | NPC capacity attributes (crew, machines, 35% contractor, crop ids) are inert in the competitor tick |
| NF-06 | Medium | Elevator slot capacity ignores NPC occupancy; standing never gates slot access |
| NF-07 | Medium | `neighbour-hansen` is not spray-relevant: drift complaints skip it |
| NF-08 | Medium | `respond_to_complaint` restores standing to the wrong neighbour |
| NF-09 | Medium | `file_complaint` magnitude is caller-controlled and unbounded (instant standing collapse) |
| NF-10 | Medium | Neighbour sales bypass grade/dockage/moisture gates applied to the player |
| NF-11 | Medium | Neighbour reputation and standing diverge; `get_reputation` is not a mirror of trade standing |
| NF-12 | Low | `communityObservationBlock` is an unwired helper |
| NF-13 | Low | Provider-facing schema drift for `file_complaint.magnitude` and `respond_to_complaint.neighbourId` |
| NF-14 | Low | `get_drift_risk` continuous risk is advisory-only; the complaint path uses a separate deposition factor |
