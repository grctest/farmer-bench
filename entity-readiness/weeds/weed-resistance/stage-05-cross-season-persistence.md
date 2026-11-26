# Stage 5 — Cross-season persistence — `weed-resistance`

Completed work orders persist across the year boundary, and `fieldMoaResistance` iterates all of them, so a same-mode streak can compound into season 2 and mechanical relief from season 1 remains applied. Zone `resistanceByMoa` persists on `realism_v1` fields. No projection is needed for this persistence.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Work orders not cleared at year boundary | source-verified | PASS | src/farmbench/engine/scenario.ts:561 (init only) |
| `fieldMoaResistance` reads all completed orders incl. prior years | source-verified | PASS | src/farmbench/engine/agronomy.ts:294-328 |
| Streak resets when mode rotates | source-verified | PASS | src/farmbench/engine/agronomy.ts:319-320 |
| Mechanical relief persists as long as the weed order is retained | source-verified | PASS | src/farmbench/engine/agronomy.ts:298-309 |
| `projectResistanceTrajectory` compounds across seasons but never settles | source-verified | FINDING (High) | src/farmbench/engine/pests.ts:651-686 (zero callers) |

## Full trace

- **Public tool/action + exact schema.** No season-boundary tool; season 2 uses `scout_field` to read the inherited factor.
- **Registration and availability predicate.** Not applicable.
- **Handler.** `runTick` reruns on the same state; resistance recomputed from the accumulated work-order list.
- **Engine mutation.** Each new spray adds a mode-of-action-stamped order; each mechanical pass adds a weed order that grants relief.
- **Scheduler/Night caller.** `runTick` (tick.ts:80-106) for all ticks; year roll at clock.ts:118-130.
- **Persisted state and invariants.** `state.workOrders` and zone `resistanceByMoa` survive snapshots; `assertStateInvariants` has no resistance assertion.
- **Observation/alert.** Scout in season 2 publishes the inherited factor; no "prior-season resistance" alert.
- **Ledger/NAV settlement.** Efficacy degradation reaches crop quality; no multi-year posting.
- **Exact source symbols.** scenario.ts:561; clock.ts:118-130; tick.ts#runTick:80; agronomy.ts#fieldMoaResistance:287-335; field-work-resistance.ts:20-58; pests.ts#projectResistanceTrajectory:651.
- **Evidence class.** source-verified; second-season behavior analytical, not runtime-probed.

## Gate notes

Exposed n/a. Reachable PASS. Executed PASS. Effective PASS. Observable PARTIAL. Settled/durable PASS. Repeatable PASS analytically.

## Stage verdict

**Partially functional** — persistence is genuine and consequential; the published projection is not the mechanism.
