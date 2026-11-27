# Stage 6 — Quality of service and enabling-tool gates (§3.6)

**Stage verdict: Partially functional. `plant_field` enforces seed inventory, frost and a zero-germination cold-soil gate; the hire neither waives nor enforces them, and the Night contractor settlement bypasses all of them. Evidence class: source-verified; runtime not re-probed.**

## Evidence matrix

| Claim | Exact source symbol | Class | Gate | Result |
|---|---|---|---|---|
| Rejection points to `plant_field` | `src/farmbench/tools/registry/machinery.ts#hire_contractor.invoke` (974–993), `enablingTool:'plant_field'` | source-verified | Observable | pass |
| Seed availability live in the enabling action | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` (1044–1058) → `src/farmbench/engine/input-market.ts#requireSeedInventoryForPlantOrder` (1232–1279), `#consumeSeedInventoryForPlantOrder` (1285–1348); failure `INSUFFICIENT_INVENTORY` with `enablingTool` `order_input` | source-verified | Effective | pass |
| Soil-temperature gate live in the enabling action | `registry-work-order-planting.ts` (913–944): `predictedSeedQuality <= 0` → `COLD_SEEDBED_ZERO_YIELD` with `enablingTool:'plant_field'` and "wait for soil temperature" advice; `varieties.ts#germinationFactor` (271–285); `timing-curves.ts#soilTemperatureGate` (179–190) | source-verified | Effective | pass (hard only at zero germination; warmer cold soil is priced free will by design) |
| Frost gate live | `registry-work-order-planting.ts` (962–1003) `FROST_RISK` via `water-rights.ts#frostPlantingGate`; override available with `frostOverride` | source-verified | Effective | pass |
| Population/stand quality persisted | `plantEffect.seedQuality` (`registry-work-order-planting.ts` 1005–1022), `crop-completion.ts#applyPlantCompletion` (515–545); stored on `field.cropStand` | source-verified | Settled | pass |
| Blocked planting leaves booking recoverable, not paid and forgotten | Booked path posts no cash; `cancel_contractor_booking` collects 25% (`machinery.ts` 1429–1505). **However** Night settlement charges full cost even when no enabling effect data exists (`coop-system.ts` 365–366, 479–492) | source-verified | Recoverable / Settled | **fail (CP-01)** |
| No caller-supplied stand or seed label bypasses the gate | `plant_field` validates crop against catalog (410–445), seed lot SKU/identity (716–783), seed SKU gate (812–835), and `applyPlantCompletion` recomputes population from `seedUnits` (467–478). **Night path** accepts an arbitrary work order's `cropId`/`seedUnits` (`labor-system.ts` 561–576) and hardcodes `populationFactor: 1` (`coop-system.ts` 377) | source-verified | Effective | **fail (CP-01)** |
| Enabling plant cannot be forged from caller labels | `machinery.ts#hire_contractor` does not accept any stand/crop label on the booked path; no bypass there | source-verified | Effective | pass for hire |

## Full trace

- **Public tool/action + exact schema.** `plant_field` (phase `M/A/E`, required alternatives field/crop/seedUnits at `registry.ts#REQUIRED_TOOL_ARGS` 262–266, generated closed schema in `input-schema-fallbacks.json#tools.plant_field`); `hire_contractor` rejection code `ENABLING_TOOL_REQUIRED` (domain rejection → `rejected`).
- **Registration / availability predicate.** `registry.ts#TOOL_REGISTRY` (380–429); `availableToolsForState` (498–517); dispatcher phase + availability (1014–1135).
- **Handler.** `registry-work-order-planting.ts#createPlantingWorkOrder` (385–1123): field/crop checks (393–445), occupancy/trafficability (464–534), seedUnits/population (591–654), seed inventory resolution (659–783), cold/frost gates (913–1003), effect build (1005–1022), work-order create/activate (1023–1061).
- **Engine mutation.** Seed lot drawdown (`input-market.ts#consumeSeedInventoryForPlantOrder` 1285–1348), work order, then `crop-completion.ts#applyPlantCompletion` (439+) on scheduler completion; Night contractor effect (`coop-system.ts#contractorBookingFieldEffect` 321–399) runs a separate, ungated plant completion.
- **Scheduler / Night caller.** `src/farmbench/engine/scheduler/index.ts` (1660–1691) completes plant work orders with try/catch → `failCropSettlement` on error; `labor-system.ts#runNightDomainPasses` (606–611) → `coop-system.ts#settleDueContractorBookings` (402–515) has **no** try/catch (CP-02).
- **Persisted state + invariants.** `field.cropStand` with `seedQuality`; `inputMarketSeedConsumption.workOrderIds` for single-draw idempotency (`input-market.ts` 1295–1337). No invariant ties a booking to a plant order (source-verified absence).
- **Observation / alert.** `COLD_SEEDBED_ZERO_YIELD`, `FROST_RISK`, `INSUFFICIENT_INVENTORY` carry enabling tools; `buildObservation` publishes soil temperature per field (`observe-views.ts` 1284) and `pendingInputs` (`tools.md#Observations`, committed design artifact).
- **Ledger / NAV settlement.** Seed expense (`registry-work-order-planting.ts#postPlantingSeedExpense` 272–381) posts `seed`/`inventory` or `seed`/`cash`. Contractor cost posts separately at Night (`coop-system.ts` 480–492). Stand valued in `scoring.ts#cropAssetValues` (951–962).
- **Exact source symbols.** `machinery.ts#hire_contractor`; `registry-work-order-planting.ts#createPlantingWorkOrder`, `#postPlantingSeedExpense`; `input-market.ts#requireSeedInventoryForPlantOrder`, `#consumeSeedInventoryForPlantOrder`; `crop-completion.ts#applyPlantCompletion`; `coop-system.ts#contractorBookingFieldEffect`; `labor-system.ts#contractorBookingEffectInput`.

## Findings

CP-01, CP-02, CP-06, CP-09. Runtime not re-probed.
