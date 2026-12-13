# Gate 6 — Observable and actionable

**Gate verdict: PASS for planting windows, frost, cold seedbed, stand/replant, calibration, seed shortage, breakdown; PARTIAL for contamination/cleaning.**

## Observation inventory (source-verified)

| Consequence | Observation | Fields | Source |
|---|---|---|---|
| Late / final planting | `past_final_planting` warning; `FINAL_PLANTING_VOID_FACTOR = 0.7` priced | crop, day, uninsured | [[src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder]] |
| Frost risk | `FROST_RISK` with forecast, buffer, covered acres, failedStandRisk, `requiresOverride` | cause, severity, override | same |
| Cold seedbed | `cold_seedbed` warning; `COLD_SEEDBED_ZERO_YIELD` refusal with min temp and advice | cause, threshold | same |
| Population out of band | `population_out_of_band` warning with actual and band | cause | same |
| Plate/meter mismatch | `PLATE_MISMATCH` / `METER_MISMATCH` refusal naming `configure_machine` | cause, expected crop, enabling tool | same |
| Tender cleanout | `TENDER_CLEANOUT_REQUIRED` naming `configure_machine` | cause, prior crop | same (enabling-tool label is wrong; see P2-05) |
| Planter uncalibrated | `PLANTER_UNCALIBRATED` notice with error %, emergence penalty and `calibrate_equipment` | cause, action | machinery-system |
| Seed shortage | `SEED_INVENTORY_SHORTAGE` / `SEED_INVENTORY_SHORTFALL` with `order_input` | cause, action | input-market, scheduler |
| Failed stand / replant | `REPLANT_REQUIRED` with economics | yes | planting path |
| Breakdown | Order pause reason + `MACHINE_GROUNDED` / structural notices naming `repair_machine` | yes | machinery-system |
| Winter lay-up | `MACHINE_LAID_UP` gate names `unlay_machine`; `MACHINE_LAID_UP` notice | yes | machine-capability, machinery-system |

## Gaps

- Seed contamination: no warning, no notice, no exit-gate status anywhere
  (P2-01).
- Planter fouling: no status field or notice; `clean_implement` not exposed
  (P2-02).
- `TENDER_CLEANOUT_REQUIRED` says `configure_machine` but the only way to
  satisfy it is the `plant_field` argument `tenderCleanoutVerified` (P2-05).

## Evidence

Source-verified. Whether agents notice these in a live run: **not re-probed**.
