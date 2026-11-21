# Stage 5 — Pivot C: exit or re-scope a failing line

**Intended behavior (from docs).** When the signal says the original plan is failing, cancel a work order, terminate a crop/intercrop/land enterprise, fire crew, or sell a machine/parcel/herd — and see sunk costs and clawbacks **before** committing. `lat.md/scheduler.md#Work orders` / `#Carry-over and resume` define cancellation; `lat.md/land-water.md#Reconsidered land enterprises` defines clawbacks; `lat.md/tool-domains.md#Work-order tools` and `lat.md/finance.md#Obligations, tax, and bankruptcy` define the settlement semantics.

## What works now

- **Exit tools perform real mutations.** Probe: `fire_worker W-1` → `employed:false`; `sell_machine M-11` → proceeds `2,022,000¢` with `commissionCents: 63,000` and `transportCents: 15,000`. `cancel_work_order` flips status and releases bindings (`engine/scheduler/work-orders.ts:555-567`); `terminate_crop` persists a `terminate_cover` work order (`lat.md/scheduler.md#Work-order tools`); `terminate_intercrop` mutates soil/residue (`lat.md/crops.md#Intercropping and polyculture`); `terminate_land_enterprise` applies a published clawback (`lat.md/land-water.md#Reconsidered land enterprises`).
- **Phase gates protect night.** Night rejects mutations with `PHASE_NOT_ALLOWED` while read-only reads, dry-run previews and phase-advance tools remain callable (`runner/dispatcher.ts`, `lat.md/simulation.md#Phase clock`). Probe: `end_phase` during reflection returned `PHASE_NOT_ALLOWED`.
- Machinery/lease sale value is honest since Wave B (`fullConditionValueCents` basis — `lat.md/machinery-labor.md#Machinery wear`), so a low-condition resale no longer mints NAV.

## What is broken or missing now

1. **Cancellation settles nothing and hides its cost.** `cancelWorkOrder` (`work-orders.ts:555-567`) only rewrites status and releases bindings — no ledger posting, no `sunkCostCents` preview. The 25% contractor clawback is reachable only through `cancel_contractor_booking` (`tools/registry/machinery.ts`), so a generic cancel escapes it (S4).
2. **No dry-run for exit tools.** `DRY_RUN_DOMAINS` = `{machinery, labor, markets, finance}` (`lat.md/tool-domains.md#Dry run`), so `terminate_crop`, `terminate_intercrop`, `cancel_work_order` and `terminate_land_enterprise` cannot be previewed; no probe-visible pre-commit cost. **Fix:** extend dry-run domains (S6).
3. **`fire_worker` has no severance settlement.** `tools/registry/labor.ts:597-606` flips `employed:false` and preserves `wagesPayableCents` with no ledger posting (probe confirmed no settlement line), while capacity frees immediately. **Fix:** post a settlement entry and surface it (S6).
4. **Lien guard bypass.** `lienSaleGuard` (`engine/lender.ts`) is not called by `sell_machine`/`sell_land`/`sellLivestock` despite a `pledge_collateral` writer, so pledged assets can be sold before lien release. **Fix:** call the guard in every asset-sell handler (S6).
5. **Sunk closing costs on land resale** and **deferred `terminate_crop` exit** remain as v1 described (cost basis excludes `closingCostsCents`; a terminate work order must later be activated with machine+operator). **Fix:** include acquisition closing costs in basis; document the activation sequence (S6/S8).

## Agent-facing guidance

Before exiting, call `terminate_land_enterprise` where a clawback applies and use the contractor-specific cancel for bookings. Read `get_upcoming_obligations`/`get_farm_plan_variance` to size the remaining payable wall. Do not assume `cancel_work_order` recovers anything — today it only stops future work, and no exit tool offers a pre-commit cost preview.
