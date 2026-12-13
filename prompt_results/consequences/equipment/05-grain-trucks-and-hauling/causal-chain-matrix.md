# Causal chain matrix

Format: `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`

Run identity: seed 1, standard label (`realism_v1` forced), full observability,
herd detail, baseline, standard difficulty, pragmatist, 365 days. Source-derived;
no runtime probe.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| B0 Baseline | Opening truck, haul in spring | Axle gate active (month 3): max ~803 bu; freight charged; delivery booking required | Queue wait and idle cost; truck wear | Truck → combine/bin → elevator | Truck state and receipt | Split load, wait for thaw | Load-gate and queue readouts | Receipt lot at elevator | Freight and fee post once | source-verified: `equipment.json#starting_fleet`, `crop-haul.ts#haulLoadGate` |
| C1 Neglected | Skip tyres calibration/service | 8% tyre fuel uplift; wear | Higher burn, breakdown risk | Truck | `calibrationDays` absent | Calibrate/repair | Raw calibration map | Lower resale | Work-order postings | source-verified: `calibration.ts#tyreFuelUpliftPct` |
| C2 Delayed | Leave wet grain while a haul is pending | Wet-holding clock advances | Heating/mycotoxin risk, grade loss | Lot → storage → other lots | `wetHoldingHours` persists | Dry/sell early | Storage alerts | Lower grade/price | Lot carried forward | source-verified: `drying.ts`, `crop-haul.ts` |
| C3 Severe/repeated | Truck breakdown mid-haul | Order paused; truck slot held | Other hauls starve | Truck → orders → combine | `outOfService` | Repair | Pause reason | Lower condition | Repair once-key | source-verified: `machinery-system.ts#createMachinerySystem` |
| C4 Cross-entity | One truck down, second haul queued | `TRUCK_ALREADY_BOUND` or queued | Harvest/bin backup | Shared slot | Binding persists | Second truck, contractor | Code names the bound order | n/a | No double booking | source-verified: `capacity.ts#truckDoubleBookingRefusal` |
| C5 Year boundary | Carry repairs, wet lot, unposted receivable | No year reset found | Next season costs and grade remain | Truck + lot | Persisted | Repair/dry in new year | Status | n/a | No silent reset | source-verified: `drying.ts`, `machinery-system.ts` |
| C6 Recovery | Split load, repair, refuel, rebook | Legal load delivers; bounded repair | Quality preserved | All | Stamps persist | Paid | `REPAIR_COMPLETED`, receipt notice | Post-repair quote | Once-keyed | source-verified: `machinery-repair.ts#repairToolEntries` |
| C7 Bypass (price/payload) | Caller supplies payload/price/grade | Ignored: catalog and calibrated limits decide | none | n/a | n/a | n/a | `ignoredArgs` where applicable | No upgrade | Gate refuses | source-verified: `crop-haul.ts#haulLoadGate` |
| C8 Bypass (refused delivery) | Haul pest-contaminated or carryover-blocked grain | Freight already paid; completion returns notice, no receipt | Grain stays, must rebook | Lot + cash | Freight persists | Rebook after cleaning (tool missing) | Pest/carryover notice | No elevator lot | No fee posted; freight sunk | source-verified: `applyHaulWorkOrder` |
| C9 Bypass (spill) | Attempt to create a haul spill | **No writer** | none | none | none | none | none | none | none | source-verified: `recordHaulSpill` no caller |
| C10 Bypass (cleanout) | Try to clean trailer bed | **Tool missing** | Carryover gate unreachable | none | none | none | Notice names a missing tool | n/a | none | source-verified: `recordTrailerBedCleanout` no caller; no `clean_trailer_bed` tool |
