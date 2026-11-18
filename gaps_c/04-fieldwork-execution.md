# 04 — Fieldwork execution detail

What happens between "order created" and "acres done": sprayer hygiene, tank mixing, nozzle/boom setup, combine + cart + truck choreography, custom crews, and residue/straw fate.

## What's covered today

- Work orders, coverage masks, zone commits, capacity, preemption, carry-over/resume — [[scheduler#Work orders]], [[scheduler#Coverage and zones]], [[scheduler#Capacity]], [[scheduler#Scheduling loop]], [[scheduler#Carry-over and resume]].
- Planting seedbed/downforce, spray efficacy/drift/REI, tile repair — [[crop-operations#Interventions]].
- Label enforcement (rate/stage/buffer/pollinator/REI/resistance), spray tickets, weed-tool economics — [[compliance-trade#Application label checks]].
- Combine loss from settings, header mismatch, rock ingestion, forage premium/rain haircut — [[crop-operations#Harvest losses and field history]].
- Physics (duration/fuel/coverage), calibration (planter error, fuel uplift), residue/tillage policy — [[engine-support#Memory and physics]], [[engine-support#Rules and calibration]], [[crops#Tillage strategy and field plans]].
- Contractor capacity/booking/cancellation/reputation — [[machinery-labor#Contractor capacity]].
- Haul, elevator queue/capacity, freight, moisture disposition — [[marketing-channels#Elevator and freight]], [[crop-operations#Hauling and storage]].

## Missing farmer/worker tasks

1. **Sprayer hygiene and mixing.** Cleanout between crops/traits (refuge/contract compliance in [[compliance-trade#Specialty contracts and identity preservation]]), tank-mix order, water pH/adjuvant, rinseate disposal. Wrong cleanout should trigger contamination downgrade, not just efficacy loss.
2. **Nozzle/boom/pressure choice.** Droplet size vs drift vs coverage tradeoff feeding the drift/deposition factors in [[weather#Field weather]] and [[compliance-trade#Application label checks]]; boom height and night-spraying decision under wind windows from [[weather#Forecasts]].
3. **Own vs custom applicator.** Pre-season booking of aerial/ground rigs with cancellation terms (already modeled generically in [[machinery-labor#Contractor capacity]] but not for spray/fertilizer passes with label-ticket handoff).
4. **Combine + cart + truck choreography.** Grain-cart sizing to combine throughput, truck cycle time to elevator queue in [[marketing-channels#Elevator and freight]], harvest-ahead-of-rain call. Header choice and ground speed are already loss levers; cart/truck starvation is not.
5. **Custom harvest crews.** Multi-day crew booking months ahead, field-ready dates, accommodation/meals, late-arrival contingency — the harvest analogue of hiring surge in [[machinery-labor#Hiring, morale, and comp]].
6. **Straw/stover fate.** Bale vs chop-and-spread vs graze decision; baler/wrapper booking, nutrient removal vs residue cover tradeoff into [[crops#Tillage strategy and field plans]] and erosion in [[crops#Soil]].
7. **Tillage timing and termination quality.** Cover-crop termination method/timing already partially in [[crops#Tillage strategy and field plans]] and [[crops#Intercropping and polyculture]]; missing is residue-manager/strip-till setup and failed-termination rework orders.

## Crop care at stake

Most yield/grade is decided in execution windows: spray timing vs label, nitrogen timing vs rain, harvest moisture vs shatter (see calibrated drydown/shatter in [[crop-operations#Valuation and moisture]]). Poor choreography turns a good agronomic plan into elevator dockage, queue rejection, or mycotoxin/wet-holding loss in [[crop-operations#Hauling and storage]].

## Implementation sketch

- **Work-order variants:** add `spray_mix_record`, `nozzle_setup`, `cart_assign`, `truck_cycle`, `bale_straw` attributes to the variant pattern in [[tool-plumbing#Work-order variants]]; keep the dispatcher as sole mutation path per [[tools#Dispatcher sessions]].
- **Scheduler:** cart/truck as bounded slots like the existing truck-slot bound in [[scheduler#Scheduling loop]]; custom-crew bookings as dated capacity reservations mirroring [[machinery-labor#Contractor capacity]].
- **Night/phase checks:** cleanout verification feeding [[compliance-trade#Chain audit and verification]]; rinseate/contamination events feeding [[community-welfare#Community standing]] complaints and [[compliance-trade#Food safety]] residue paths.
- **Tools:** `record_tank_mix`, `set_nozzle_setup`, `assign_grain_cart`, `book_custom_crew`, `set_straw_fate`, each with dry-run support per [[tool-domains#Dry run]] where physics allow.
- **Accelerators:** [[tool-domains#Work-order tools]], [[crop-operations#Operation handlers]], [[engine-support#Effects and commands]], [[marketing-channels#Elevator and freight]].

## Agent test

"200 ac corn at 24% moisture, rain in 36 h, elevator queue 2 h, one combine + one cart + two trucks. Set moisture/shatter tradeoff, choreograph carts/trucks, decide dry vs deliver-wet, log tank cleanout for next IP soy field."
