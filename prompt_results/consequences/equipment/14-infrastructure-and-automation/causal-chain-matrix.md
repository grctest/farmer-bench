# Causal chain matrix

Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence
---|---|---|---|---|---|---|---|---|---|---
Baseline | Assets inspected, fence sound, generator fueled | Condition nominal, power available | Normal decay | Services available | Stamps | Routine repair | Status OK | Full resale | Balanced ledger | `infrastructure-assets.ts`; `power-system.ts`
Neglected | Defer ditch/culvert inspection | Failure roll at due day | `failed`, condition -15 | Drainage derate, field gating | Failure persists | `repair_infrastructure_asset` | Due + failure notices | Lower yields | Repair posting once | `infrastructure-assets.ts:3217+`
Delayed | Blocked outlet before storm | Retention stamp, ponding | Flood exposure to fields/structures | Neighbours/water | Stamps FIFO-capped | Clear outlet, drain | `waterOpsAlerts` | Crop loss | Bounded liability | `water-operations.ts#setDrainageBlocked`; `tile-drainage.ts`
Severe/repeated | Fail pump under load | Dependent orders blocked | Irrigation/water/milking stop | Dairy, crops | Failure | Repair | Refusal ids | Lost output | Once | `infrastructure-assets.ts#pumpDependentOrdersGate`
Cross-entity | Grid outage + heavy automation | Power gate closes | Cooling/milking/irrigation stop | Enterprises | Outage days | Generator/refuel | Reserve alert | Milk/crop loss | Fuel posting | `power-system.ts#advancePowerNight`; `automation.ts:519`
Year boundary | Carry failure/drift/outage debt | Nothing clears in source | Next-season cost | All | Stamps persist | Repair | Due renews | Continued loss | No reset found | state modules
Recovery | Inspect, repair, service, clear | Condition restored, failure cleared | Capacity returns | Field/enterprise | Repair stamp | Paid quote | Repair notice | NAV recovers | Once | `infrastructure-assets.ts:902,996`
Bypass | Failed fence with livestock | Predation risk unchanged | No extra kills | Herd | Failure persists | Repair only for theft | Predation alerts unchanged | Understated loss | No posting | F1; `predation.ts#predationRisk`
Bypass | 24 lifetime predation events | Further draws skipped | Predation permanently zero | Herd | Events retained | None | Risk view still advertises | No loss | No posting | F2; `predation.ts:922-924`
Bypass | Night predation with fresh bedding drop | Risk priced from pre-decay bedding | One-night lag | Herd | Decay persists | None | Alerts | Slight | Bounded | F3; `predation.ts:920-925`
Bypass | Drift a moisture sensor | Drift rises, notice names `recalibrate_sensor` | Advice error widens permanently | Irrigation decisions | Drift persists | **No registered tool** | Notice with phantom tool | Wrong irrigation | No recovery posting | F4; `sensor-irrigation.ts:86,142`
Bypass | Sell generator automation asset | Generator capacity/fuel/transfer cleared | No backup power | Automation | Sale stamp | Reinstall | Status | Lower NAV | Sale posting | `automation-assets.ts#sellAutomationAsset`
