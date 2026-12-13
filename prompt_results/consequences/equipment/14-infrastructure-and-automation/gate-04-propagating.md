# Gate 4 - Propagating

Real callers reach fields, livestock, crops, water, power loads, automation
rules, neighbours and shared capacity.

## Verified propagation (source-verified)

- **Drainage -> fields/crops:** tile drainage derate, ponding, waterlogging and yields.
- **Access failure -> field work:** blocked orders and lost windows.
- **Pump -> irrigation/water/milking:** shared gate blocks dependent orders; a dairy tank loses cooling in an outage.
- **Power -> automation loads:** `powerAvailable` ANDs at Night automation gating (`automation.ts:519`).
- **Runoff -> neighbours/water:** persisted stamps with spread field ids and off-farm scope policy.
- **Energy sites -> NAV/export:** metered settlement and decommission liability.
- **Fence/gate -> theft:** `farm-security.ts` consumes `infrastructureKindFactor`.
- **Shared capacity:** orders consume crew/machine slots.

## Gap

Fence/gate failure does not propagate to predation (F1).

## Verdict

Propagation is real except the enclosure-to-predation link.
