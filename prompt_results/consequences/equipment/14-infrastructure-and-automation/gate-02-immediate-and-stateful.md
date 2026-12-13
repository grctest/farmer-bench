# Gate 2 - Immediate and stateful

First material effect changes persisted asset condition/failed stamp, field
trafficability/drainage, livestock safety, water/power, automation/sensor or
liability.

## First persisted mutations (source-verified)

| Trigger | First mutation |
|---|---|
| Night asset failure | `failed: true`, `failedYearIndex/Day`, condition -15 |
| Blocked outlet | drainage state stamp; tile retention and field water change |
| Failed access/drainage | field work blocked with failed ids |
| Pump failure | dependent irrigation/stock-water orders blocked |
| Drainage runoff | FIFO-capped runoff/contamination stamps on field(s) |
| Grid outage | power seam `gridUp:false`, outage days; generator fuel drawn |
| Automation wear | asset condition -1 per executed Night, annual maintenance billed |
| Sensor drift | `drift` raised nightly from the persisted install/service date, notice |
| Storm/flood | asset/structure/machine condition and resale write-down |
| Predation event | head/value loss, death movement record |

## Verdict

Reachable triggers mutate persisted state; the unregistered sensor recovery (F4) leaves drift permanently.
