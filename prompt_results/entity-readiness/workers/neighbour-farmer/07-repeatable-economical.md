# Stage 7 — Repeatable and economical

Persona: seed `farmbench-audit-neighbour-hansen-01`, standard ruleset, default home-place farm, 365-day horizon. Rows **source-verified** unless labelled committed-artifact. No dispatcher probe was run.

## Evidence matrix

| Repeat / guard / economic check | Mechanism | Exact source symbol | Evidence | Result |
|---|---|---|---|---|
| Second trade cycle works | standing moves ±1/+2 per trade, cash and inventory mutate again; no one-shot lock on neighbour trade | `src/farmbench/tools/registry/community.ts#trade_with_neighbour` (~969-985, ~1143-1159) | source-verified | Pass |
| Repeat lend → return → lend works | `return_equipment` clears `onLoanTo` and sets `status='returned'`; a later lend creates a new `LOAN-EQUIP-...-<n+1>` id | `src/farmbench/tools/registry/community.ts` (~1332-1357, ~1245-1246) | source-verified | Pass (but no real capacity transfer — `NF2026-02`) |
| Complaint → response → later complaint works | `consumeComplaintRecord` marks the first consumed; new complaints get new record ids | `src/farmbench/engine/community.ts#consumeComplaintRecord`, `#complaintRecordId` | source-verified | Pass |
| Guard: duplicate lending fails safely | `MACHINE_ON_LOAN` with unchanged state; caller `feeCents` echoed, not posted | `src/farmbench/tools/registry/community.ts` (~1193-1200) | source-verified | Pass |
| Guard: fractional quantity / over-cap donation / replay fail safely | safe-integer checks; `INTAKE_CAPACITY_EXCEEDED` names `nextWindow` and keeps state; `DUPLICATE_DONATION` | `src/farmbench/tools/registry/community.ts` (~920-922, ~1411, ~1455-1465, ~1548-1572) | source-verified | Pass |
| Guard: caller fee / caller price ignored | equipment fee derived; neighbour sale price derived and `sellSpotLot(priceIsStateDerived=true)`; `buildSettlementTicket` rejects double reputation | `src/farmbench/tools/registry/community.ts` (~1214-1229, ~1091-1116); `src/farmbench/engine/elevator.ts#buildSettlementTicket` (~969-976) | source-verified | Pass |
| Guard: drift complaint bounded and downwind-only | magnitude clamped 0.5–1.5; `neighbourIsDriftExposed` requires distance + crop + bearing geometry; standing delta clamped 0..100 | `src/farmbench/engine/community.ts#clampComplaintMagnitude`, `#neighbourIsDriftExposed`; `src/farmbench/engine/crop-interventions.ts` (~378-411) | source-verified | Pass |
| Guard: standing never silently reset by caller | only engine helpers write standing; no tool accepts a standing arg; invariants clamp 0..100 | `src/farmbench/engine/community.ts#adjustNeighbourStanding`; `src/farmbench/engine/state/invariants-community.ts` (~47-49) | source-verified | Pass |
| Guard: slot cannot be forged/double-booked | slot id/capacity state-derived; `SLOT_FULL` with `nextAvailableDay`; `farmBookedUnits` bounded by invariant | `src/farmbench/tools/registry/logistics.ts#withFarmSlotReservation`; `src/farmbench/engine/state/invariants-advanced-systems.ts` (~724-737) | source-verified | Pass |
| Second season durability | standing/complaints/loans/reputation are serialized state; no year reset found | `src/farmbench/engine/community.ts#adjustNeighbourStanding`; `src/farmbench/engine/scenario.ts#buildStartingState` | source-verified | Pass (mechanism); not runtime-probed |
| 365-day terminal reachability | no fixed-seed dispatcher probe performed | — | runtime-probed: none | Not verifiable |
| Technical support | all stages wired except capacity/elevator effects | Stages 1–6 above | source-verified | Partially functional |
| Economic viability of the relationship | standing repricing published; profitability depends on trade volume, complaint costs and elevator access, none measured from one seed | `communityStandingMultiplier`, `communityTermsMultiplier`, `scoring.ts` standing overlay | source-verified + committed-artifact | Not established |

## Economics reconciliation (source-derived, not runtime-probed)

- Trade price bands: a sell to standing 50 pays 1.000× the grade-adjusted quote; to standing 100 pays 1.05×; to standing 0 pays 0.95×. A buy at standing 100 pays 0.95× base, at standing 0 pays 1.05×. Complaint delta per event is `−max(1, round(12 × eventBand × magnitude))` cents of standing, so repeated drift complaints compound into worse terms through the same multiplier.
- Money flows once per action into `postLedgerEntry`; standing gains are bounded (trade +1/+2, loan return +5, donations +8/+≤12, response ≤12) and donated standing is removed from NAV. No source path lets a caller mint cash or set a standing value directly.
- The only measured economics in this folder are **committed-artifact** (published reference year, acceptance fixtures). Neither generic reference profitability nor one seed is used to claim this relationship is profitable, per the prompt.

**Result: Partially functional.** Guard paths and repeat mechanics are source-verified; economic viability and 365-day terminal reachability are not established without a runtime probe. Elevator booking at the primary key (`NF2026-01`) and absent capacity transfer (`NF2026-02`) are the material technical detractors.
