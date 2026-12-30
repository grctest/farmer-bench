# 08 — Interaction with fields, herds, machines and staff

## Scope

Verify the booking consumes a real `fieldId` and phase M/A/E, that harvest settlement
changes the crop stand and inventory on that field only, that a compatible header and
machine state are honoured if the service supplies them, that crew-days substitute for
unavailable operator capacity without double-counting owned labour, and that nearby herds,
hives and fields are not spuriously damaged.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| A booking requires a real, non-energy `fieldId` | source-verified | `UNKNOWN_FIELD`, `FIELD_IS_ENERGY_SITE` guards in `hire-contractor.ts` | PASS |
| Settlement changes only the named field | source-verified, runtime-probed | `contractorBookingFieldEffect` finds the field by `item.supplierId`; probe harvested only `F-001` (corn lots 7401/7552 from a single field) | PASS |
| No other field / herd / hive is touched by a booking or its settlement | source-verified | `settleDueContractorBookings` touches `fields`, `inventory`, `ledger`, `reputation`, `notices`, `scheduled` only; no livestock/apiary mutation | PASS |
| A contractor job does not wear or fuel an owned machine | source-verified | synthetic order `machineId: 'CONTRACTOR'`; `applyHarvestCompletion` looks up `state.machinery.machines.find(equipmentId)`, so nothing matches; `hire_contractor` returns `fuelCents: 0, wearHours: 0, machineId: null` | PASS |
| Crew-days do not double-count owned labour or operator hours | source-verified | `opMap` contractor order has `operatorId: 'CONTRACTOR'`; `labor-system.ts` skips `order.operatorId === 'CONTRACTOR'` when accruing hours; immediate path does not bind a worker | PASS |
| Contractor crew-days substitute for owned operator capacity | source-verified | booking consumes `crewDays` from the seeded pool and does not touch the operator-hour budget; no worker is assigned | PASS |
| Header compatibility is honoured when the service supplies a header | source-verified, runtime-probed | `headerCoversCrop` gate; wrong header → `IMPLEMENT_INCOMPATIBLE { enablingTool: 'configure_machine' }`; probe (immediate) ran with the default catalog header | PASS |
| Machine condition/state is not required for contractor work | source-verified | no machine lookup in the immediate contractor harvest branch; `machineId: 'CONTRACTOR'` | PASS |
| The service stays distinct from owned-machine and operator work orders | source-verified | `WO-CONTRACTOR-*` / `<id>-C` synthetic records are separate from owned `workOrders` binding paths; `machineId: null` for the immediate completed order | PASS |
| Immediate hire rejects a zoned field and points at `harvest_field` | source-verified | `ZONED_HARVEST_USE_HARVEST_FIELD` with `enablingTool: 'harvest_field'` | PASS |
| The grazing/herd systems do not read the contractor booking as a field operation | source-verified | no caller of `bookContractor` outside the contractor domain; no livestock code path reads `contractor_booking` | PASS |

## End-to-end trace

- **Public tool / action / schema**: `hire_contractor` (`fieldId`/`field_id`, `acres`,
  `headerId`, `trafficOverride`); `cancel_contractor_booking`.
- **Registration and availability predicate**: `hire_contractor` M/A/E, `externalLaborAllowed`.
- **Handler**: `hire-contractor.ts` field lookup, zoned-field refusal, harvest branch.
- **Engine mutation**: `fields[]` stand → harvested; `inventory` grain lot;
  `workOrders` synthetic completed order.
- **Scheduler / Night caller**: `runNightDomainPasses` → `settleDueContractorBookings`.
- **Persisted state and invariants**: one field's `cropStand` cleared (or perennial
  regrow); `state.inventory` lot; `state.harvestLog` row; `assertScheduledItems`.
- **Observation / alert**: booking row `fieldId`; observation discloses
  `standStage`; no alert names another field.
- **Ledger / NAV settlement**: `contractor_expense` debit; inventory lot value in NAV.
- **Source symbols**: `hire-contractor.ts` field/header blocks, `coop-system.ts`
  `contractorBookingFieldEffect`/`settleDueContractorBookings`,
  `crop-completion-harvest.ts#applyHarvestCompletion`.

## Stage verdict

**Fully functional (source-verified, partially runtime-probed).** Contractor work is
field-scoped, uses no owned machine or operator, does not touch other fields or herds, and
header compatibility is enforced on the immediate path.

## Findings

None specific to this stage. (`CH-02` — the booked pass drops the combine header/setting
context — is scored in stage 6.)
