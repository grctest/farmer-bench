# Gate 7 - Recoverable at real cost

Inspection, repair, clearing, service, replacement and decommission are
reachable, bounded and charged once without erasing history.

## Verified (source-verified)

- `repair_infrastructure_asset` (cash or construct-work-order path), `repair_structure`, `repair_tile`.
- Outlet clearing/blocking through `manage_water_ops`.
- `serviceAutomationAsset`, `buysAutomation`/`sell_automation`, `chargeAutomationAnnualMaintenance` once per asset-year.
- `refuel_generator`, `service_cooler`, generator replacement/installation.
- `retire_enterprise` discharges decommission liability once.
- Repair does not erase failed history except through the documented clear.

## Gaps

- Sensor recalibration has no reachable tool (F4).
- Predation stops forever after 24 events with no reset (F2).

## Verdict

Recovery is reachable and priced except sensor recalibration.
