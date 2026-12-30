# Stage 06 — Quality of service and enabling-tool gates

**Verdict: Partially functional (source-verified).**
No-till is genuinely refused at hire time (and re-checked at Night settlement),
trafficability is a real gate, and the observation names `set_tillage_system` as
the enabling tool. The outdoor work-window gate that the owned till path enforces
is bypassed by the contractor path (F-03), and the trafficability gate ignores
tile drainage relief (F05).

## Evidence matrix

| Requirement | Public tool / action | Handler / engine | Persisted state | Observation / alert | Source symbol | Class |
|---|---|---|---|---|---|---|
| No-till refuses the hire | `hire_contractor {service:'till'}` | `tillageSystemForbids(field,'till')` → `TILLAGE_SYSTEM_CONFLICT` with `tillageSystem`, `reason`, `enablingTool: 'set_tillage_system'` | state returned unchanged | code in tool result | `hire-contractor.ts:338`; `src/farmbench/engine/tillage-policy.ts#tillageSystemForbids` | source-verified |
| Strip-till also refuses (ridge allows) | — | `TILLAGE_FORBIDDEN_OPERATIONS`: `no_till`/`strip_till` forbid `till` and `plow`; `ridge` forbids only `plow` | — | reason string | `tillage-policy.ts#TILLAGE_FORBIDDEN_OPERATIONS` | source-verified |
| No-till refused again at settlement | booked `till` → Night | `settleDueContractorBookings` checks `tillageSystemForbids(target,'till')`, removes the booking and posts `CONTRACTOR_TILLAGE_CONFLICT` with **no charge** | scheduled item removed | notice names `set_tillage_system` | `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` | source-verified |
| Caller label cannot override persisted no-till | — | handler reads `field.tillageSystem` from state; no input key for tillage system | — | — | `hire-contractor.ts:338`, `tillage-policy.ts` | source-verified |
| Trafficability gate | `hire_contractor` | `!isTrafficable(field.soil)` → `FIELD_NOT_TRAFFICABLE`; reason `frozen`/`saturated`; enabling tool `end_day` or `manage_water_ops action:outlet` | unchanged | code + enabling tool | `hire-contractor.ts:350`; `soil.ts#soilTrafficabilityReason` | source-verified |
| Wet/frozen booked hire deferred, not charged | booked `till` → Night | settles only when trafficable; otherwise defers up to 3 nights then forfeits; no charge while deferred | `dueDay` advanced, deferral counter | `CONTRACTOR_BOOKING_DEFERRED` | `coop-system.ts:1341` | source-verified |
| Residue/mulch consequences live through completion | `till` effect | `residueRetention` from `tillagePolicyFor(field)`; wet `compactionAfterPass`; organic matter, weed, phosphorus | `state.fields` | field readout | `crop-operations.ts#applyFieldOperationCompletion` | source-verified |
| Outdoor work-window gate | owned till work order | `workWindowGateForOrder(state,'till',trafficable)` → `outdoor`; smoke ≥55 or lightning refuses | — | code/enabling tool | `src/farmbench/engine/work-windows.ts#workWindowGateForOrder` | source-verified |
| Observation names next enabling tool | observation / alerts | `CONTRACTOR_SERVICE_ENABLING_TOOL.till='hire_contractor'`; notice tool map; booking alert names `cancel_contractor_booking` / `hire_contractor` | — | `tillBookingAlerts` | `src/farmbench/engine/observe-alerts.ts#tillBookingAlerts` | source-verified |

## Trace

1. **No-till refusal.** At hire time (immediate and future-booking alike) the
   handler calls `tillageSystemForbids(field, 'till')` before any cash, capacity or
   notice mutation. A no-till or strip-till field gets
   `TILLAGE_SYSTEM_CONFLICT` with `enablingTool: 'set_tillage_system'` and the
   input state object returned by reference. There is no input field a caller could
   use to override the persisted `field.tillageSystem`.
2. **Settlement re-check.** A booking made while the field was conventional, then
   re-planned to no-till before Night, is not charged. The Night sweep removes the
   scheduled row and emits `CONTRACTOR_TILLAGE_CONFLICT` with no cash posting and
   no standing change.
3. **Trafficability.** Immediate hires check `isTrafficable(field.soil)` and
   refuse wet/frozen ground with a specific reason and the two recovery tools.
   Booked till defers while the field is untrafficable (up to the shared deferral
   cap, then forfeits). The till effect itself still computes a wet-compaction
   penalty through `compactionAfterPass`, even though the gate normally prevents
   that condition from being reached.
4. **Residue / soil consequences.** The till branch of
   `applyFieldOperationCompletion` applies the field's `TillagePolicy`
   (residue retention, compaction factor), wet/frozen uplift, organic-matter
   incorporation from residue, weed seedbank suppression, phosphorus stratification
   retention, clearing of `plowRequiredNext`, failed-stand clearing, and lime
   incorporation. This is a live field manager, not an advisory label.
5. **Work-window.** The owned path applies
   `workWindowGateForOrder(state, operation, trafficable)` both at work-order
   creation (`registry-work-orders.ts`) and at dispatch (`scheduler/index.ts`).
   `workWindowOperationForOrder('till')` returns `'outdoor'`. The contractor hire
   never calls that gate, and `workWindowBlock` only accepts `'spray' | 'harvest'`.

## Findings

- **F-03 (Medium):** a contractor till can be completed on a smoke-restricted or
  lightning day; the owned till path would refuse it. The same applies to booked
  till settlement. Fix both entry points to consult the `outdoor` work-window
  verdict.
- **F-05 (Medium):** the till trafficability gate uses raw soil state while the
  daily `field.trafficable` flag accounts for tile drainage relief, so the gate can
  disagree with the observation.
- **F-02 (Medium):** the residue/soil consequences are applied, but the prepared
  seedbed stamp is not.
