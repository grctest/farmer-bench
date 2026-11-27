# Stage 6 — Quality of service and enabling-tool gates

**Stage verdict: Not functional.** The direct `plant_field` gate is sound, but
the booked drill path can establish a stand with no seed inventory, no
soil-temperature/frost gate, and no identity check on the field — and can throw
inside the Night tick. This is the core-loop defect of the audit.

## Persona anchors

Seed `1`, `standard`, day 1–365. The persona treats the hire as capacity only,
buys seed, checks `get_fields`/soil temperature, and expects a cold seedbed to
block or defer drilling rather than silently create a stand.

## Evidence matrix

| Claim | Class | Source symbol (file:line) | Result |
|---|---|---|---|
| Rejection points to `plant_field` | source-verified | `machinery.ts:975-992` | `enablingTool: 'plant_field'` for drill |
| Seed availability live in enabling action | source-verified | `registry-work-order-planting.ts:1046-1058` | `requireSeedInventoryForPlantOrder`, then `consumeSeedInventoryForPlantOrder` |
| Soil-temperature gate live in enabling action | source-verified | `registry-work-order-planting.ts:913-944` | cold warns; `predictedSeedQuality <= 0` → `COLD_SEEDBED_ZERO_YIELD` with `enablingTool: 'plant_field'` |
| Frost gate live in enabling action | source-verified | `registry-work-order-planting.ts:962-1003` | `FROST_RISK` / override |
| No caller-supplied stand/seed label bypasses `plant_field` | source-verified | `registry-work-order-planting.ts:656-667, 717-783, 887-912` | seed lot identity, trait licence and SKU gates checked |
| Stand population/quality persisted | source-verified | `crop-completion.ts#applyPlantCompletion` :438-478; effectData seedQuality `registry-work-order-planting.ts:1005-1022` | populationFactor and seedQuality ride the work order |
| Booked drilling leaves booking recoverable if blocked | source-verified | `coop-system.ts:425-477` | deferral/expiry notices; **not** tied to enablement — CD-01 |
| Night settlement bypasses all enabling gates | source-verified | `labor-system.ts#contractorBookingEffectInput` :553-580; `coop-system.ts#contractorBookingFieldEffect` :364-388 | CD-01 Critical |
| Night settlement can throw in `runTick` | source-verified | `crop-completion.ts:467-478`; `tick.ts:99-104` | no try/catch around systems |
| Booking not consumed by `plant_field` | source-verified | `registry-work-order-planting.ts:385-1123` | CD-07 High |

## Full trace

| Trace element | Detail |
|---|---|
| Public tool/action + exact schema | `plant_field` (`registry/field-work.ts:87-116`) with `fieldId`, `cropId`, `seedUnits`, `machineId`, `operator`, `trafficOverride`, optional `seedLotId`, `variety`, `planterDepthIn`, `targetPopulationPerAcre`, `frostOverride`, `forecastMinC`; proposed `contractorBookingId` not present (CD-07). |
| Registration / availability predicate | `plant_field` phase `*`, provider-visible; per-field preconditions (`perennialBlock`, `enterpriseUse`, `trafficable`) at `field-work.ts:99-113` and `registry-work-order-planting.ts:392-534`. |
| Handler | `field-work.ts:96-114` → `createPlantingWorkOrder` :385-1123. |
| Engine mutation | Seed consumption :1049-1057; work order :1023-1028; activation :1059-1061; field `cropStand` at completion (`crop-completion.ts:438-478`). |
| Scheduler/Night caller | `maybeActivateCropWorkOrder` :1059 → scheduler in `runTick` (`systems.ts:166-176`). Booked path: `labor-system.ts:606-611` Night settlement. |
| Persisted state + invariants | `state.inventory`, `state.fields[].cropStand`, `state.workOrders`, `state.scheduled`; `tick.ts:102-103`. |
| Observation / alert | `COLD_SEEDBED_ZERO_YIELD` data includes soilTempC, minGerminationTempC, `enablingTool:'plant_field'`, advice "wait for soil temperature" :930-943; `FROST_RISK` :987-1003. |
| Ledger / NAV settlement | Seed expense `postPlantingSeedExpense` :1069-1078; contractor cost posted separately once at Night (`coop-system.ts:480-492`). |
| Exact source symbols | `registry-work-order-planting.ts#createPlantingWorkOrder`, `field-work.ts#fieldWorkToolEntries`, `coop-system.ts#contractorBookingFieldEffect#settleDueContractorBookings`, `labor-system.ts#contractorBookingEffectInput#runNightDomainPasses`, `crop-completion.ts#applyPlantCompletion`. |
| Evidence class | source-verified. |

## Gate disposition

- **Exposed / Reachable:** pass for the direct enabling action.
- **Executed:** pass for direct `plant_field`; the booked path executes without the gate.
- **Effective:** **fail** — CD-01 allows a stand with no seed or soil gate; CD-07 means the hire is not bound to the enabling work.
- **Observable/recoverable:** partial — direct rejections are specific, but a paid-but-unenabled booking has no dedicated notice and loses its spec terms (CD-13).
- **Settled/durable:** fail for the booked path (stand minted / tick abort risk).
- **Repeatable/economical:** not verifiable.

## Related findings

CD-01 (Critical), CD-07 (High), CD-13 (Medium).
