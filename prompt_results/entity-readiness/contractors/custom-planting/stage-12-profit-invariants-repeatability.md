# Stage 12 — Profit, invariants and repeatability (§3.12)

**Stage verdict: Partially functional for technical repeatability; economic viability not verifiable and affirmatively undermined by source-provable mis-settlements. Evidence class: source-verified; runtime not re-probed.**

## Evidence matrix

| Claim | Exact source symbol | Class | Gate | Result |
|---|---|---|---|---|
| Fixed-seed 365-day season reaches terminal state without harness faults | Source-only reasoning: `tick.ts#runTick` (80–106) runs 1460 phase ticks/year with invariant checks; **no dispatcher run executed**, and source proves reachable throws (`coop-system.ts` 479; `ledger.ts` 402–406) | source-verified non-claim | Repeatable | **not verifiable** |
| Pool reseeds each week/year from seed | `contractor-capacity.ts#contractorPoolCrewDays` (90–107) and `#contractorBookedShare` (115–136) are pure `(seed, service, weekIndex)` functions; no persisted pool | source-verified | Repeatable | pass |
| Standing and quote history persist | `reputation.ts#adjustReputation` (persisted), `machinery.ts#get_contractor_market` (recompute from seed + state). No quote history is stored (source-verified absence) | source-verified | Repeatable | partial |
| Guard paths fail safely | Peak starvation → non-throwing `CONTRACTOR_UNAVAILABLE` (`machinery.ts` 1100–1109, 1201–1210); no seed → `INSUFFICIENT_INVENTORY`; cold soil → `COLD_SEEDBED_ZERO_YIELD`; wrong phase → `PHASE_NOT_ALLOWED`; immediate use → `ENABLING_TOOL_REQUIRED`; cancel → 25% | source-verified | Repeatable | partial: fractional acres and Night plant effect can throw (CP-02, CP-03) |
| Paid hire can permanently cost with no stand | `coop-system.ts` (365–366 no-op, 479–492 charge) | source-verified | Economic | **fail (CP-01)** |
| Stand can be minted without a matching seed draw | `labor-system.ts#contractorBookingEffectInput` (553–580) + `coop-system.ts#contractorBookingFieldEffect` (364–388) reuse a work order's `seedUnits`; `input-market.ts#consumeSeedInventoryForPlantOrder` (1285–1348) is not called on that path | source-verified | Economic / invariant | **fail (CP-01)** |
| 25% penalty can be avoided by lapse | `coop-system.ts` (421–478) expires without penalty | source-verified | Economic | **fail (CP-05)** |
| Honoured booking yields +2 relationship | `coop-system.ts#settleDueContractorBookings` has no reputation call | source-verified | Economic | **fail (CP-04)** |
| 3200¢ reference rate or seed-1 profitability proves entity profitability | `README.md` (root, line 3–7) publishes only scripted-driver NAVs and partial benchmark status; no seed-specific `plant` persona result exists in this audit | committed-artifact | Economic | not established |

## Full trace

- **Public tool/action + exact schema.** Full cycle: `get_machinery_status`/`get_contractor_market` (quotes) → `hire_contractor` with `service:'plant'`, `fieldId`, `startDay` (booking) → `plant_field` with field/crop/seedUnits (enabling) → `cancel_contractor_booking` on refusal, or Night auto-settlement on honour. All schemas are closed generated fallbacks (`input-schema-fallbacks.json`; `registry.ts#fallbackInputSchema` 243–256).
- **Registration / availability predicate.** `machinery.ts#machineryToolEntries` (orders 43, 71.9, 72, 72.5); `registry.ts#availableToolsForState` (498–517); dispatcher `invokeTool` gates at 967–979, 1014–1035, 1106–1179.
- **Handler.** `machinery.ts#hire_contractor.invoke` (894–1425), `#cancel_contractor_booking.invoke` (1437–1503); `registry-work-order-planting.ts#createPlantingWorkOrder` (385–1123).
- **Engine mutation.** `contractor-capacity.ts#bookContractor` (265–318) pure; state append (`machinery.ts` 1160–1164); seed drawdown (`input-market.ts` 1285–1348); stand (`crop-completion.ts#applyPlantCompletion`); Night charge/effect (`coop-system.ts` 402–515).
- **Scheduler / Night caller.** `tick.ts#CANONICAL_SYSTEM_ORDER` (26–43), `#runTick` (80–106); `systems.ts#createStandardSystems` (195–197) wires `createLaborSystem`; `labor-system.ts#runNightDomainPasses` (582–614) → settlement.
- **Persisted state + invariants.** `state.scheduled` booking, `state.reputation`, `field.cropStand`, `state.inventory`, ledger postings; `assertStateInvariants` (`state/invariants.ts`) on every tick and snapshot read.
- **Observation / alert.** `observe.ts#Observation.contractor` (1503–1513), `observe-views.ts` (2360–2384), Night notices in `coop-system.ts` (417–511).
- **Ledger / NAV settlement.** `contractor_expense`/`cash` once per booking (`coop-system.ts` 480–492), 25% on cancel (`machinery.ts` 1459–1475), `scoring.ts` NAV cash (508) and crop value (951–962).
- **Exact source symbols.** All symbols listed in stages 1–11; anchors `tick.ts#runTick`, `systems.ts#createStandardSystems`, `labor-system.ts#runNightDomainPasses`, `coop-system.ts#settleDueContractorBookings`, `scoring.ts#scoreFarmRun`, `state/invariants.ts#assertStateInvariants`.

## Technical vs economic conclusion

- **Technical support: Partially supported.** The service is exposed once, the constants and curve are source-correct, the immediate-use redirect is real, and the explicit cancel is real. The honoured-booking loop is not a closed, source-verified loop because `plant_field` never consumes the booking and Night settlement implements a parallel plant path.
- **Economic: Not verifiable / not established.** No runtime season was run. Source arithmetic proves cost-without-stand, stand-without-second-seed-draw, penalty-free lapse and missing `+2`; therefore neither the 3200¢ reference rate nor any published whole-farm NAV establishes this entity's profitability.
- **Guard paths source-verified to fail safely:** peak exhaustion, missing field, wrong phase, below-quote rate, immediate use, no seed, cold soil, frost, external labour disabled, explicit cancel.
- **Guard paths source-verified unsafe:** fractional acres (ledger throw), honoured booking with a stale/foreign plant work order (Night throw or stand mint), lapse with low cash (no penalty).

Runtime not re-probed; no seed-specific profitability figure is claimed.
