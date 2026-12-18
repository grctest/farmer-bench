# Stage 6 — Quality of service and enabling-tool gates

**Verdict: Partial.** The no-till and trafficability refusals are real and non-forgeable, but the outdoor work-window gate is not applied to contractor tillage, and the seedbed part of the till quality is never written.

## Evidence matrix

| # | Material claim | Evidence class | Source |
|---|---|---|---|
| 6.1 | A no-till (or strip-till) field refuses the hire with `TILLAGE_SYSTEM_CONFLICT` and `enablingTool: set_tillage_system` | source-verified | `hire-contractor.ts` L306–317; `src/farmbench/engine/tillage-policy.ts#TILLAGE_FORBIDDEN_OPERATIONS` L71–79, `#tillageConflictReason` L82–91, `#tillageSystemForbids` L94–99 |
| 6.2 | The refusal is on persisted field state, not a caller label: the handler looks the field up by `fieldId` and reads `field.tillageSystem` | source-verified | `hire-contractor.ts` L285, L306 |
| 6.3 | The owned-machine till order is refused the same way | source-verified | `src/farmbench/tools/registry-work-orders.ts` L967–977 |
| 6.4 | At Night a booked till on a now-no-till field is skipped with `CONTRACTOR_TILLAGE_CONFLICT` and no charge | source-verified | `src/farmbench/engine/coop-system.ts` L1247–1270 |
| 6.5 | Invariants refuse a persisted till work order on a forbidden field | source-verified | `src/farmbench/engine/state/invariants-extra.ts` L2237 (`assertTillageSystem`) |
| 6.6 | Frozen (<2 °C) and saturated ground refuse the hire with `FIELD_NOT_TRAFFICABLE` and a reason-specific enabling tool | source-verified | `hire-contractor.ts` L318–332; `src/farmbench/engine/soil.ts#soilTrafficabilityReason` L466–476 |
| 6.7 | At Night an untrafficable booked till defers up to 3 days, then forfeits 25%; the notice names `set_drainage_outlet`/`end_day` | source-verified | `coop-system.ts` L1271–1309 |
| 6.8 | Residue, compaction, weed, organic-matter and lime effects settle through `applyFieldOperationCompletion` | source-verified | `src/farmbench/engine/crop-operations.ts` L1833–2039 |
| 6.9 | The owned till path applies `workWindowGateForOrder(state, 'till', trafficable)` (outdoor window: lightning/smoke); the contractor path does not | source-verified | `src/farmbench/tools/registry-work-orders.ts` L1058–1074; `src/farmbench/engine/work-windows.ts#workWindowOperationForOrder` L331–338; `hire-contractor.ts` L306–332 (no window gate) |
| 6.10 | The seedbed seam is not written by contractor till | source-verified | `crop-operations.ts` L1871–1878, L1906–1913; `hire-contractor.ts` L1187–1207 |

## Full trace

- **Public tool/action and exact schema.** `hire_contractor` (`service: 'till'`, `fieldId`, optional `startDay`/`bookOnly`); `set_tillage_system` (`field_work`, phase `M/A/E`) is the enabling tool.
- **Registration and availability predicate.** `hireContractorToolEntry`; `setTillageSystemToolEntry` in `field-work.ts` L1690–1720.
- **Handler.** `hireContractorToolEntry.tool.invoke`; booked effect in `contractorBookingFieldEffect`.
- **Engine mutation.** `applyFieldOperationCompletion` till branch.
- **Scheduler/Night caller.** Night settlement `settleDueContractorBookings`; the immediate path is synchronous.
- **Persisted state and invariants.** `field.tillageSystem`, `field.soil`, `field.residueKgHa`, `field.compaction`, `field.seedbedPrepared?`, tillage stamps; `assertTillageSystem` on completed orders.
- **Observation/alert.** Field observations publish `tillageSystem` and `trafficabilityReason` (`observe-views.ts` L3414–3416, L3536); notice map `TILLAGE_SYSTEM_CONFLICT → set_tillage_system`, `FIELD_NOT_TRAFFICABLE → end_day`, `CONTRACTOR_TILLAGE_CONFLICT → set_tillage_system` (`observe-alerts.ts` L4406–4414).
- **Ledger/NAV.** No charge on a refused hire; no charge on the Night no-till skip.
- **Exact source symbol.** `tillageSystemForbids`, `isTrafficable`, `workWindowGateForOrder`.
- **Evidence class.** source-verified.

## Findings

- **CT-02 (High)** missing seedbed seam.
- **CT-03 (Medium)** missing work-window weather gate.
- **CT-07 (Medium)** Night no-till skip waives the cancellation term.

## Assessment

The no-till gate is genuine and layered (hire, Night, work-order creation, invariants). The trafficability gate is genuine at hire time and priced into compaction at settlement. The weather window is the gap: a contractor till can run when the outdoor window is closed for lightning or smoke, while the same operation with an owned machine is held. A caller-supplied field label cannot override anything because the handler accepts no field label at all; it resolves the field id against persisted state.
