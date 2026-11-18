# 06 — Fleet, shop, farmyard, and stored-grain readiness

Keeping machines, buildings, roads, fuel, power, and stored grain ready: the unglamorous work that decides whether planting/harvest windows are met.

## What's covered today

- Wear, hours/distance, breakdown/roll/repair, service intervals, rotor/cracked-grain loss, cold-start/grounded gates — [[machinery-labor#Machinery wear]].
- Fuel burn/discounts/tank reserve/delivery, yard tank — [[machinery-labor#Fuel and logistics]].
- Buy/sell/lease/auction, lay-up notice, factory options — [[machinery-labor#Acquisition and auctions]].
- Calibration due/overdue, planter error, fuel uplift — [[engine-support#Rules and calibration]].
- Buildings/bins/silos/wells/pumps/generators inventory, inspection due days, failure blocking fieldwork, failed-bin shrink — [[land-water#Farm utilities]].
- Power availability/outage/fuel burn, automation asset wear/service, cameras — [[land-water#Farm utilities]], [[scheduler#Capital automation]].
- Drying, aeration/EMC, mycotoxin, bin prep/spoilage, wet-holding clocks — [[crop-operations#Hauling and storage]].
- Safety certs, hazard rates, bin entry/dust-fire, heat/ergonomic factors, PPE — [[environmental-systems#Worker safety]].
- Upkeep accrual/debt/deferral tradeoffs, overhead reserve — [[machinery-labor#Inputs and upkeep]].

## Missing farmer/worker tasks

1. **Preventive-maintenance shop.** Oil/filters/grease/air-filter schedule by hours, coolant/belt/hose checks, winter lay-up and de-winterize, torque/pressure checks. Service intervals exist; the parts-and-bay scheduling to meet them does not.
2. **Parts inventory and dealer lead times.** Filters/belts/shear-pins/tires on hand vs overnight order; parts-run driving time competing with fieldwork; dealer service booking with multi-day backlog at planting/harvest.
3. **Precision-ag upkeep.** Yield-monitor/guidance calibration, RTK subscription renewal, sensor cleaning, software updates — information-fidelity analogue of [[information-programs#Sensors and subscriptions]].
4. **Buildings and ventilation.** Roof/gutter, sliding-door/winch, curtain/fan/thermostat, heater service, rodent-proofing; ventilation failure is a fast poultry/dairy welfare event beyond current housing bands in [[community-welfare#Housing and pasture]].
5. **Roads, yards, snow.** Grading lanes, gravel, culvert/ditch checks already partly in [[land-water#Drainage]] ditch assets; missing is snow removal roster, yard mud management (rock/gravel), and equipment staging that blocks or frees the day's first pass.
6. **Fuel and chemical storage compliance.** Double-wall/containment, spill-kit, placarding, delivery access — enforced alongside SPCC-style inspection already hinted in [[finance-night#Transfers and compliance]] inspections.
7. **DOT and truck readiness.** Pre-trip inspection, driver logs/hours-of-service, 80k GVW/axle limits and spring postings already in [[machinery-labor#Machinery wear]] calibration notes, CDL gate in [[engine-support#Timing and task assignment]] — but no systematic vehicle file, medical-card/annual-inspection tracking, or weigh-station delay risk.
8. **Stored-grain watch.** Temperature-cable rounds, fan/aeration control, headspace snow/rain ingress, sweeping bins, load-out planning — the weekly discipline behind the spoilage math in [[crop-operations#Hauling and storage]].

## Crop/animal care at stake

A missed bearing or flat tire at V6 or at 24% corn moisture costs more than its repair bill: it forfeits the planting/harvest window priced in [[crops#Planting timing and weather losses]] and [[crop-operations#Valuation and moisture]]. Poor ventilation or frozen drinkers converts housing from asset to mortality source. Grain-store neglect turns grade premium into mycotoxin discount.

## Implementation sketch

- **State seams:** `shopJobs` (PM due by hours/date, bay assignment), `partsStock` (on-hand, reorder point, lead time), `buildingChecks`, `vehicleFiles` (inspection/medical-card dates), `grainWatch` (bin temp/moisture rounds). Bounded like [[state-seams#Field and records]]; validated like [[invariants#Foundation and extra]].
- **Scheduler:** shop/yard/grain-watch as low-crew orders competing in [[scheduler#Capacity]] with preemption rules from [[scheduler#Scheduling loop]]; overdue PM raises breakdown hazard from [[machinery-labor#Machinery wear]] rather than inventing new physics.
- **Night passes:** inspection-lottery extension from [[finance-night#Transfers and compliance]] for DOT/SPCC/vehicle files; bin-watch Night updates feeding existing spoilage factors.
- **Tools:** `schedule_pm`, `order_parts`, `book_dealer_service`, `log_pre_trip`, `log_bin_round`, `inspect_building`. Dry-run where physics allow per [[tool-domains#Dry run]].
- **Accelerators:** [[machinery-labor#Machinery wear]], [[machinery-labor#Inputs and upkeep]], [[land-water#Farm utilities]], [[tool-catalog#Machinery and labor]], [[compliance-trade#Records and logbooks]].

## Agent test

"Planting in 10 days: two tractors past service hours, one truck annual inspection expired, grain still in bin with rising headspace temp, snowmelt yard ruts. Sequence shop, parts, dealer, and bin work without missing the planting window."
