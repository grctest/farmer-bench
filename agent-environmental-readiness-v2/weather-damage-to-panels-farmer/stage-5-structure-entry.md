# Stage 5 — Structure entry

Question: does a damaged structure reduce energy capacity/revenue?

## Design intent

`lat.md/enterprise-economics.md#Diversified enterprises`: conversion records the site as a structure so NAV and forced-liquidation haircuts apply. The prompt asks whether the structure entry reflects damage.

## What works

- `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` (`:584-624`) stores `capacityKw = acres × ENERGY_METER_PROFILES[technology].capacityKwPerAcre` (solar 12 kW/acre, `:84-93`), `performanceRatio` 0.8, and appends a structure with `condition: 100` and `resaleValueCents = capital × DIVERSIFIED_RESALE_SHARE`.
- `#settleEnergyContracts` (`:688-824`) looks the structure up by id (`:717-719`), computes `conditionFactor = energyCapacityFactor(structure?.condition ?? 100)` (`:728`, helper `:111-115`), and multiplies metered kWh by it (`:733`). Read-only probe with one solar acre: condition 100 → 121,776 c / 15,222 kWh; 50 → 60,888 c / 7,611 kWh; 10 and 0 → 48,000 c (40% contracted floor) with kWh 1,522 and 0.
- `lastSettledConditionFactor` is persisted on the site (`:799`) and returned in settlement data (`:820`), so the effect is auditable.
- `diversifiedDisposalProceedsCents` (`:357-370`) also applies `energyCapacityFactor` to structure resale at disposal, and `repair_structure` restores condition (and hence future capacity).

## What is broken / missing

- Capacity is derated **only at settlement**, not on the stored `EnergySite`: `capacityKw` stays at the installed nameplate value, so `get_enterprise_status` overstates live capacity after damage. There is no ongoing capacity cap that blocks other systems.
- The 40% floor (`ENERGY_CONTRACTED_FLOOR_SHARE = 0.4`, `:97`) means a completely destroyed array still pays 480 dollars/acre; damage cannot reduce revenue below that floor.
- No tool exposes `effectiveCapacityKw` or a "panel damaged, settlement will be cut" advisory before the annual call.

## How to fix

- Persist and publish `effectiveCapacityKw = capacityKw × conditionFactor` on the site and in `get_enterprise_status`/`buildObservation`.
- Make the contracted floor conditional on a minimum structure condition (e.g. zero payout below 10% condition) so total loss is consequential.
