# Stage 3 — Pivot via real tools

**Status: PARTIAL.** Three tools mutate state; `buy_land` cannot proceed at seed 1.
*Evidence: runtime-probed + source-verified.*

Seed-1 dispatcher probe:
- `manage_bees {action:'establish'}` → `ok:true`, colonies created; `activeDomains`
  grew to include `apiary` and `bees`.
- `buy_machine {equipmentId:<cheapest>, used:true}` → `ok:true`; fleet grew.
- `buy_livestock {species:'beef_cow_calf', head:4}` → `BATCH_BELOW_MINIMUM` (a valid
  minimum-batch constraint, not a wiring defect); the tool is registered and routed.
- `buy_land {parcelId:'river_bottom_80'}` → `INSUFFICIENT_FUNDS`
  (required 42,432,000¢ vs cash 10,000,000¢). Even on success it would only change land
  tenure, not `activeDomains` (stage 4). *runtime-probed.*

`lat.md/state-model.md#Active domains` lists no land domain. (committed-artifact)
Fix for the land probe: add financing (down payment + `borrow_operating_line`) before
calling `buy_land`; fix for the mechanic is stage 4's domain row.
