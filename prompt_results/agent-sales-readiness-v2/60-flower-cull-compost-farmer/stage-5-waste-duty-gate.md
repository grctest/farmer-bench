# Stage 5 - Waste duty gate

- Status: **dead/missing duty kind**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/engine/waste-system.ts#WasteDutyKind` (74), `#WASTE_DUTY_KINDS` (88), `#DUTY_COST_CENTS` (106), `#chargeWasteDuty`, `#wasteStandingHit`, `#advanceWasteNightTick`.

## What works

Eleven waste duties are modelled (`container_return`, `chemical_disposal`, `spill_cleanup`, `used_oil`, `tyres_batteries`, `plastic_twine`, `dead_stock`, `manure_storage`, `dust_control`, `well_decommission`, `noxious_weeds`) with published cost bands; `chargeWasteDuty` posts a real cash cost in the collect/contain tools and the Night sweep accrues fines with a standing hit for unmanaged waste.

## What is broken

`WasteDutyKind` has no flower-cull (or horticultural-cull) member, and nothing in the waste system reads flower lots. Unmanaged cull flowers therefore produce no duty, no fine and no standing hit - the "real cost or standing hit when cull flowers are left unmanaged" stage does not exist. The route is at best the generic `plastic_twine`/`dead_stock` duty, which does not name the material.

## Fix

Add a `horticultural_cull` (or reuse `dead_stock` with a flower material) duty with a published per-occurrence cost, have the Night sweep detect expired/unmanaged cull lots, and charge through `chargeWasteDuty` with a standing hit.
