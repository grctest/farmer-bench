# 13 — Harvest choreography and straw/stover fate

**Priority: P2** · Merged from: gaps_c/04 (items 4–6; the sprayer items live in doc 03)

Between "order created" and "acres done", harvest has a logistics layer the scheduler does
not model: the combine's throughput vs the grain cart vs the truck cycle to the elevator
queue, and the decision of what happens to straw and stover after the header passes.
Header choice, ground speed, moisture, and combine settings are already loss levers;
cart/truck starvation is not.

## Why it matters

Poor choreography turns a good agronomic plan into elevator dockage, queue rejection, or
wet-holding loss — the combine starves while a truck sits in the elevator line, or a rain
event catches a half-filled field. The straw/stover decision couples livestock (baling
feed), soil (residue cover vs nutrient removal), and cash (straw sales) into one bounded
choice with real tradeoffs.

## What exists today (do not rebuild)

- Work orders, coverage masks, capacity with truck-slot bounds, preemption, carry-over
  (`lat.md/scheduler.md` §Work orders, §Capacity, §Scheduling loop).
- Combine loss from settings, header mismatch, rock ingestion; moisture-coupled harvest
  loss; calibrated drydown/shatter (`lat.md/crop-operations.md` §Harvest losses and field
  history, §Valuation and moisture).
- Elevator queue throughput/wait hours, daily bushel caps, freight, moisture disposition
  (`lat.md/marketing-channels.md` §Elevator and freight).
- Contractor capacity with booking, cancellation, reputation
  (`lat.md/machinery-labor.md` §Contractor capacity).
- Residue/tillage policy with fuel, erosion, residue multipliers
  (`lat.md/crops.md` §Tillage strategy and field plans); erosion and runoff pricing
  (`lat.md/crops.md` §Soil).

## What to build

### Cart and truck choreography

- A grain-cart assignment as a bounded slot beside the existing truck slots: cart capacity
  vs combine throughput determines in-field starvation loss; the truck cycle (haul
  distance × elevator queue wait from `elevatorQueueWaitHours`) determines when the cart
  fills and the combine pauses. A seeded starvation penalty applies when either is short —
  a real, visible cost of bad choreography.
- `assign_grain_cart` / `assign_truck_cycle` as work-order attributes at activation (doc
  04's operator/machine preference pattern), with the dry-run preview showing projected
  starvation for a given assignment before the day starts.
- The harvest-ahead-of-rain call: the forecast confidence interval against acres
  remaining, combine throughput, and queue depth, surfaced as an evening decision aid (a
  read-only projection like doc 08's window view — never hidden truth).

### Custom harvest crews

Multi-day dated bookings of a crew (combine + cart + header) extending the existing
contractor model with field-ready dates and a late-arrival contingency clause — the
harvest analogue of hiring surge. Cancellation terms already exist; add the crew-calendar
conflict check (two farms wanting the same week).

### Straw and stover fate

`set_straw_fate` per harvested small-grain field: `bale | chop_spread | graze_stubble`.
- Bale: consumes baler capacity (doc 01's baler), produces straw lots (bedding for doc 05
  or sale), removes nutrients (N/P/K export priced through the existing nutrient-balance
  accounting) and reduces residue cover (erosion multiplier via the tillage policy).
- Chop-spread: keeps residue credit, costs a pass.
- Graze-stubble: standing stubble becomes grazable forage days through the existing
  grazing machinery, depositing manure nutrients back.
One decision, four ledgers: feed, soil, cash, and labor.

## Out of scope here

Sprayer tank-mix/nozzle items (in doc 03, minus nozzle wear); DOT/vehicle compliance around
trucking (excluded); custom *slaughter* processing (excluded — abattoir only).

## First slice

1. One cart slot model with starvation loss on a corn harvest order.
2. Truck-cycle time from existing elevator queue math feeding the same penalty.
3. `set_straw_fate` bale vs chop on wheat with nutrient removal and residue effects.
4. One custom-crew booking with a field-ready date and a lateness clause.

## Agent test

"200 ac corn at 24% moisture, rain in 36 h, elevator queue 2 h, one combine, one cart,
two trucks. Set the moisture/shatter tradeoff, choreograph cart and trucks, decide
dry-vs-deliver-wet — and the following week, choose straw fate on the wheat field with
bedding short and erosion-prone slopes."

## Acceptance criteria

- Absent attributes: harvest behaves exactly as today; standard hashes unchanged.
- Starvation loss is deterministic, bounded, and attributable (the diagnostics say which
  resource starved the combine).
- Straw fate changes nutrient export, residue, and bedding inventory through existing
  paths; no new residue model.
- Crew bookings reuse contractor capacity and cancellation economics.
- Invariants reject cart/truck assignments on unknown orders.

## lat.md anchors to reuse

| Anchor | Why |
|---|---|
| `lat.md/scheduler.md` §Capacity / §Scheduling loop | Truck-slot pattern to mirror for carts |
| `lat.md/marketing-channels.md` §Elevator and freight | Queue/wait math for truck cycles |
| `lat.md/crop-operations.md` §Harvest losses and field history | Where starvation loss lands |
| `lat.md/crops.md` §Tillage strategy and field plans | Residue/nutrient multipliers for straw fate |
| `lat.md/machinery-labor.md` §Contractor capacity | Custom-crew booking economics |
| `lat.md/tool-domains.md` §Dry run | Preview for assignment choices |

**Absence check**: `rg '(grainCart|cartStarv|truckCycle|strawFate|stoverFate|customHarvestCrew)' src` → no hits; re-run before implementation.
