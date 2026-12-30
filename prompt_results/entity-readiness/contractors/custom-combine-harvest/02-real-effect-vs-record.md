# 02 — What the hire actually does versus what it only records

## Scope

Verify that the hire is more than a ledger line: the synthetic `WO-CONTRACTOR-HARVEST`
reaches `applyCropWorkOrderCompletion` only when `cropStand.stage === 'mature'`, that the
work order binds real crew-days and an actual harvest operation, that a non-mature stand is
refused rather than silently settled, and that the booked crew-day record, the locked cost
and the real grain/tonnage outcome are distinct.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| `combine_harvest` maps to the `harvest` operation | source-verified | `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_SERVICE_FOR_OPERATION`; `src/farmbench/engine/coop-system.ts#contractorBookingWorkOrder` (service→operation ternary); `src/farmbench/tools/registry/machinery/hire-contractor.ts` `opMap` | PASS |
| Immediate path runs `applyCropWorkOrderCompletion` on a mature stand | source-verified, runtime-probed | `hire-contractor.ts` harvest branch (`operation === 'harvest' && field.cropStand?.stage === 'mature'`); probe `matureParity.immediateCornBu = 7401` | PASS |
| Immediate path stamps `contractorCombine: true` and header/combine settings into `effectData` | source-verified | `hire-contractor.ts` `effectData: WorkOrderEffectData = { kind: 'harvest_crop', cropId, contractorCombine: true, ... }` | PASS |
| Booked Night path runs the same `applyCropWorkOrderCompletion` | source-verified, runtime-probed | `coop-system.ts#settleDueContractorBookings` → `#contractorBookingFieldEffect`; probe `matureParity.bookedCornBu = 7552` | PASS |
| Booked path passes `contractorCombine` / combine settings | source-verified, runtime-probed | `coop-system.ts#contractorBookingFieldEffect` builds `{ kind: 'harvest_crop', cropId }` only; probe booked 7552 bu vs immediate 7401 bu on the same state | **FAIL — CH-02** |
| Booked path skips the shared harvest boundary gate | runtime-probed | probe `saturatedGate`: immediate `PRECONDITION_FAILED` (stand stays `mature`), booked settles (`bookedStandAfter: null`, `bookedCashDelta: -140000`, `CONTRACTOR_BOOKING_SETTLED`) | **FAIL — CH-01** |
| Immature stand refused on immediate hire, non-destructively | runtime-probed | probe `immatureImmediate`: `CROP_NOT_MATURE`, `stage: null`, `enablingTool: advance_one_day` | PASS |
| Immature stand deferred at Night with no charge | source-verified | `coop-system.ts#deferUnharvestedContractorBooking`; `settleDueContractorBookings` `stage !== 'mature'` branch | PASS |
| `BIN_FULL` storage gate applies to the synthetic work order | runtime-probed | probe `binFullGate`: immediate `OK` and booked settles, `binFullNotices: 0`; guard at `crop-completion-harvest.ts:783` requires `state.workOrders.some(id === order.id)` | **FAIL — CH-05** |
| The grain outcome is a real inventory lot, not a notice | source-verified, runtime-probed | probe `matureParity.immediateHarvestLogs = 1`, `bookedHarvestLogs = 1`; `harvestLog` rows | PASS |
| A caller cannot declare a perfect harvest by a booking-time label | source-verified | `effectData` is built server-side from `field.cropStand.cropId` and catalog rows; unknown-header and out-of-scope-header calls return `IMPLEMENT_INCOMPATIBLE` | PASS |
| A failed harvest leaves the stand intact and posts no charge | source-verified | `settleDueContractorBookings` `next === beforeEffect` branch defers; `hire_contractor` returns before the ledger call | PASS |

## End-to-end trace

- **Public tool / action / schema**: `hire_contractor` (domain `machinery`, action
  `hire_contractor`, phase `M/A/E`, order 72) with `REQUIRED_TOOL_ARGS.hire_contractor =
  [['service','operation'], ['fieldId','field_id']]`.
- **Registration and availability predicate**: `TOOL_REGISTRY` → `providerVisibleTools` →
  `availableToolsForState` (`isAgentAdmitted`, `tool.available = externalLaborAllowed`,
  plus the explicit `registry.ts:1109` external-labour filter).
- **Handler**: `hire-contractor.ts` `hireContractorToolEntry.tool.invoke` harvest branch
  (gate → header row → `harvestGateOutcome` → `allocateWorkOrderId` → synthetic order →
  `applyCropWorkOrderCompletion`).
- **Engine mutation**: `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`
  → `crop-completion-harvest.ts#applyHarvestCompletion`; produces the grain lot and a
  `harvestLog` row.
- **Scheduler / Night caller**: immediate path is synchronous inside the tool; the booked
  path is `labor-system.ts#runNightDomainPasses` → `coop-system.ts#settleDueContractorBookings`
  → `#contractorBookingFieldEffect` → `#contractorBookingWorkOrder` (id
  `WO-CONTRACTOR-<bookingId>`, operation `harvest`) → `applyCropWorkOrderCompletion`.
- **Persisted state and invariants**: `state.inventory` lot, `state.harvestLog`,
  `scheduled` booking row (removed on settle), `state.notices`
  (`CONTRACTOR_BOOKING_SETTLED` / `CONTRACTOR_CROP_NOT_MATURE`);
  `readStateInvariants` via `state/invariants-extra.ts#assertScheduledItems`.
- **Observation / alert**: `observe-views.ts` contractor booking rows expose `standStage`,
  `enablingTool`, `nextEnablingTool`; `observe-alerts.ts:3343` `contractor:combine:<id>`
  alert names `harvest_field` or "wait for maturity" and `cancel_contractor_booking`.
- **Ledger / NAV settlement**: `postLedgerEntry` debits `contractor_expense` and credits
  `cash` once per settled booking (see stage 9); the grain lot becomes NAV via
  `scoreFarmRun`.
- **Source symbols**: `hire-contractor.ts#hireContractorToolEntry`,
  `coop-system.ts#contractorBookingFieldEffect`, `#contractorBookingWorkOrder`,
  `#settleDueContractorBookings`, `#deferUnharvestedContractorBooking`,
  `crop-completion-harvest.ts#applyHarvestCompletion`, `crop-completion-harvest.ts:783`
  (`BIN_FULL` guard).

## Stage verdict

**Partially functional.** The immediate hire is a real, gated harvest and the booked Night
settlement does cut a mature stand into a real grain lot. Two material divergences remain:
the booked path skips the shared harvest boundary gates (`CH-01`) and the combine loss/dock
physics (`CH-02`), and both paths bypass the `BIN_FULL` storage gate (`CH-05`).

## Findings

- `CH-01` (High) — booked Night harvest skips `harvestGateOutcome` / `workWindowBlock`.
- `CH-02` (Medium) — booked Night harvest omits `contractorCombine`, dropping loss/dock parity.
- `CH-05` (Medium) — the `BIN_FULL` guard is keyed on order presence and never fires for the
  synthetic contractor order.
- `CH-06` (Low) — the booked settlement persists no completed work order.
