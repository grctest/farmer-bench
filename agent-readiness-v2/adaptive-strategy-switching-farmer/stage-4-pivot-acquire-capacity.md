# Stage 4 — Pivot B: acquire capacity (land, crew, machinery)

**Intended behavior (from docs).** Add acreage, hands and equipment mid-season; confirm new fields are targetable by `plant_field` and new resources enter `get_action_capacity`/scheduling. `lat.md/land-water.md#Parcels and ownership` covers land purchase; `lat.md/scheduler.md#Capacity` and `#Crew capacity caveat` define capacity; `lat.md/machinery-labor.md#Acquisition and auctions` defines equipment acquisition.

## What works now

- **`buy_land` creates a real, plantable field.** `tools/registry/leases.ts:61-175` charges market value + closing costs and appends a field (`leases.ts:149-162`). Probe: `buy_land(crp_ready_strip_35)` → field `F-002` (35 ac, total `6,426,000¢`), invariants OK. This is the load-bearing land-pivot link.
- **`hire_worker` and `buy_machine` are real mutations.** Probe: `hire_worker role=field` → `W-1` (hiring cost `5,000¢`); `buy_machine equipmentId=utility_tractor_75` → `M-11` (cost `2,800,000¢`, delivered, with `fullConditionValueCents`).
- **FIXED — capacity follows live state.** `engine/scheduler/capacity.ts#capacityResourcesForState` (`:49-69`) derives crew from headcount and machines from the delivered, serviceable fleet; the dispatcher calls it at session creation and per invocation (`runner/dispatcher.ts:288,1022`). Probe: `get_action_capacity` machines `10 → 11` after the purchase; `crew: 2`, `schedulableMachines: 11`.
- Crop-work tools bind a runnable machine/operator or queue the order rather than charging seed for a `proposed` order that never runs (`lat.md/scheduler.md#Crew capacity caveat`, Wave B in `implementation-status.md`).

## What is broken or missing now

1. **Leased acreage is still not plantable.** `create_lease` only appends `state.leases.agreements` (`tools/registry/leases.ts:49-54`); no `state.fields` materialization, so `plant_field` cannot target a lease. The scenario's "buy land **or lease** → new fields enter `plant_field`" holds only for buying. **Fix:** materialize a field for non-grazing land leases (S6).
2. **Field-id reuse after a sale.** `buy_land` mints `F-${len+1}` (`leases.ts:127`; `land-auctions.ts:29`) while `sell_land` deletes fields (`leases.ts:275`); a sell-then-rebuy can regenerate a duplicate id that `assertUniqueIds` rejects (S5).
3. **No preview for land/lease purchases.** `DRY_RUN_DOMAINS` excludes leases (`lat.md/tool-domains.md#Dry run`); price/closing/total appear only in post-commit `data`. **Fix:** add `leases` to dry-run domains (S6).
4. **Required-argument trap.** `plant_field` requires `seedUnits`/`seed_units`; probe-style calls without the alias get `VALIDATION_ERROR`. `hire_worker` likewise rejected `role: field_hand` with `validRoles: [operator, field, livestock, logistics, foreman]` before accepting `field`. **Fix:** publish required args and valid enums in tool descriptions (S8).

## Agent-facing guidance

Prefer `buy_land` over leasing when the goal is new plantable acres; budget against the probed ~10M¢ starting cash (the 35-acre CRP strip at `6,426,000¢` was affordable, an 80-acre parcel was not). After buying, verify the new field id and pass `seedUnits` to `plant_field`. Hiring and buying genuinely raise `get_action_capacity` now; that part of the pivot is fixed.
