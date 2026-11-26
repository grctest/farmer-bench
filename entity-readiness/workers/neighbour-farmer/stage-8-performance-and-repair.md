# Stage 8 — Performance, coaching and autonomy

This stage verifies that the agent can see standing/band and a next enabling action, that good dealing measurably raises standing, and that a repaired relationship restores terms/slot access while a neglected one does not silently recover.

## Evidence matrix

| Material claim | Public tool / action and schema | Registration / availability predicate | Handler and engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Exact source symbols | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Standing and band visible with a next enabling action | `get_community`, `get_reputation`, `get_drift_risk`, `respond_to_complaint` | orders 84/83/91/90, phases `*`,`*`,`*`,`M/A/E` | read tools return band/complaints/risk; respond writes standing | complaint notices created at night carry enabling tool | standing persisted | `communityAlerts` enablingTool `respond_to_complaint`; `get_drift_risk` `enablingTool: spray_field` | n/a | `engine/community.ts#communityAlerts:974`, `tools/registry/community.ts#get_drift_risk:935` | source-verified |
| Consistent good dealing raises standing | `trade_with_neighbour` (+1 buy/+2 sell), `share_equipment` (+5), `donate` (+8/+up to 12) | orders 85/86/87, phase `M/A/E` | each calls `adjustNeighbourStanding` with positive delta | n/a | standing bounded 0–100 | `get_community` band changes | donate cash posts a `professional_fees` expense | `tools/registry/community.ts#trade_with_neighbour:399`, `#share_equipment:531`, `#donate:603` | source-verified |
| Repair restores prices/terms; neglect does not silently recover | standing→price via multipliers; no decay helper | n/a | positive deltas raise standing, complaint deltas lower it | night causal/event complaints can lower standing | no passive standing decay found | n/a | terms/NAV follow standing | `engine/community.ts#communityStandingMultiplier:98`, `#communityTermsMultiplier:106` | source-verified (partial) |
| Slot access restored by repair | no standing→slot predicate | n/a | n/a | n/a | n/a | n/a | n/a | `tools/registry/logistics.ts#scheduleHaulBooking:418` | source-verified (gap) |

## Full trace

**Public tool/action and exact schema.** `get_community` returns neighbour standing, band and complaint counts. `get_drift_risk` returns `driftComplaintRisk`, `windMs`, `windDirectionDeg`, the neighbour list, and `enablingTool: 'spray_field'`. `respond_to_complaint` returns `neighbourId`, `kind`, `costCents`, `standingRestored`.

**Registration/availability predicate.** All single registrations; read tools phase `*`, respond phase `M/A/E`; no availability predicate or prerequisite. An agent can always observe standing and, when a complaint notice exists, act to repair it.

**Handler and engine mutation.** Positive standing deltas are applied in `trade_with_neighbour` (+1/+2), `share_equipment` (+5) and `donate` (+8 product, `min(12, 2+amount/25000)` cash), all through `adjustNeighbourStanding`. `respond_to_complaint` restores `min(12, debit)` standing. There is no general "coaching" mechanic; the repair actions are the duties themselves.

**Scheduler/Night caller.** Night complaints can lower standing between days (`applyCommunityComplaintEvents`), so a neglected relationship can degrade; no passive recovery exists. Positive standing only comes from explicit tool calls.

**Persisted state and invariants.** Standing and `lastInteraction*` fields are written by `adjustNeighbourStanding` and validated by `invariants-community.ts`.

**Observation/alert.** Complaint alerts name `respond_to_complaint` as the enabling tool (community.ts:1003). Band is visible in `get_community`. `buildObservation` shows neighbours with standing (observe-views.ts:1075).

**Ledger/NAV settlement.** `donate` cash posts a balanced `professional_fees` expense; product donation reduces inventory with no cash movement. Standing repair changes future price/terms and `standingCents` NAV adjustment.

**Repair of slot access.** Not implemented: `scheduleHaulBooking` does not read neighbour standing, so a repaired relationship does not restore any slot access (NF-06). This is a partial gap relative to the stage expectation.

## Stage verdict

**Partially functional.** Standing/band and next actions are visible; consistent dealing measurably raises standing and neglect does not silently recover; repair restores price/terms. The slot-access part of "repair" is not wired (NF-06), and the cash mint in `share_equipment` (NF-01) means one "good dealing" action can also create unearned cash, contaminating the economics of repair.

Gates: Exposed pass; Reachable pass; Executed pass; Effective partial (NF-06); Observable pass; Settled partial (NF-01); Repeatability not probed.
