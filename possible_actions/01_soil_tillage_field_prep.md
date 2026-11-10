# 01 — Soil, Tillage & Field Prep ("What Not To Do")

Applies to all 15 crops. Soil classes A+ / A / B+ / B / C set the yield
ceiling; tillage, stones, compaction, pH and residue decide how much of it
you actually get. Every mistake below is something a keen farmer does
*trying to help the crop*.

## 1.1 Choosing / judging the field

- Planting a high-input crop (corn, potatoes, sugar beets) on C soil to "prove
  the doubters wrong" instead of matching crop to soil class.
- Putting potatoes/sugar beets on a stony field without ever picking stones,
  then wondering why the buyer docks bruised roots.
- Planting winter wheat on a flood-prone river-bottom parcel with no drainage
  plan — loses the overwintering stand.
- Ignoring the `plow_required_next` flag after potatoes/sugar beets ("the
  ground looks fine") and planting straight into the compacted pan.
- Corn-on-corn because "it worked last year", eating the disease + N-demand
  modifier instead of rotating with soybeans for the N credit.
- Renting/buying the biggest parcel (e.g. Dad's 240 ac) without checking whether
  the starting shed fleet can physically cover it in-window.
- Delegation: telling an employee "prep the fields" without naming *which*
  fields — they till the wheat stubble you wanted mulched and leave the potato
  ground unploughed.

## 1.2 When and whether to till

- Ploughing wet ground (after rain, poorly drained field first) and smearing it
  into a compacted pan — trying to "get ahead of the weather".
- Deep-tilling every acre every year out of habit, burning diesel + hours +
  moisture for zero benefit on ground that needed only a cultivator pass.
- The opposite: skipping tillage entirely on ground flagged as needing plough
  (root-crop ground, heavy residue) to "save the soil", then getting a
  stand/ceiling penalty at emergence.
- Using the subsoiler as a cheap plough substitute where inversion was actually
  required (heavy residue / sod), leaving trash on top to hairpin the planter.
- Tilling across the slope / up-and-down instead of on contour, inviting gully
  erosion in the first spring storm.
- Working ground that is too dry and powdery, destroying structure and losing
  the little moisture there was.
- Delegation: "cultivate Field 4 today" with no implement specified — employee
  takes the chisel plow when the agronomy plan called for the field cultivator,
  or vice versa.

## 1.3 Compaction (the Clarkson classic)

- Running the loaded grain truck / full slurry tanker across wet fields to
  "save one trip", leaving ruts that haunt emergence all season.
- Tilling, spreading and planting with the big 300 hp tractor + heavy implement
  on soft ground when the 75 hp utility unit would have done, because bigger
  feels faster.
- Never varying tramlines / traffic paths, so compaction spreads across the
  whole field instead of being confined.
- Wrong tyre pressure / ballast (road pressures in the field) — more slip, more
  fuel, more compaction — because nobody checked the tyre chart.
- Spreading manure/slurry when the soil is saturated ("the store is full, it
  has to go somewhere") — compaction + runoff + a nutrient-management-plan
  violation in one pass.
- Delegation: not telling the driver any route, so they take the shortest line
  through the wettest corner with the heaviest load.

## 1.4 Stones

- Skipping the stone picker on root-crop ground ("it looks clean enough") —
  harvester damage + bruised potatoes/beets the buyer rejects.
- Rolling to bury large stones instead of picking them — roller only handles
  *small* stones; large ones still wreck the lifter and bruise roots.
- Driving heavy machines over stony ground at speed, chipping knives/discs and
  accelerating wear.
- Picking stones *after* planting instead of before, driving over the young
  stand to fix a job that should have been done first.
- Selling picker stone to the debris crusher but forgetting the time/fuel cost
  made the whole operation net-negative on a tiny acreage.

## 1.5 Seedbed & residue (mulch / roll bonuses)

- Burying stubble immediately after harvest instead of mulching first — throws
  away the +2.5% mulch bonus on stubble crops
  (wheat, barley, oats, sorghum, sunflowers, soybeans, corn).
- Mulching *after* cultivating (wrong order) so the bonus never triggers.
- Skipping the post-sowing roll to "save a pass", losing the +2.5% rolled bonus
  and leaving small stones in the seedbed.
- Rolling when the soil is too wet, capping/crusting the surface so emergence
  is worse than unrolled.
- Rolling delicate small-seeded crops (canola) with too much weight / wrong
  speed, burying seed too deep indirectly via a smeared surface.
- Leaving the field rough and cloddy for small-seeded crops (canola, alfalfa,
  clovers) that need a fine firm seedbed — "it'll be fine" — then blaming the seed.
- Delegation: employee rolls the wrong field, or rolls outside the bonus window,
  because the instruction said "roll when you can" with no date/field.

## 1.6 Lime & pH incorporation order

- Applying lime but never incorporating it (no tillage pass after), so it sits
  on top and the pH correction is years late.
- Incorporating in the wrong order: tilling first, *then* liming, then planting
  with no incorporation pass — same failure with extra steps.
- Buying/using a spreader that is not lime-capable (compat flag unchecked) and
  discovering it at the field edge with a full load and a closing window.
- Liming ground that does not need it ("a bit can't hurt") while the field that
  flagged depleted gets nothing — cash burned, 10–15% ceiling drag kept.
- Applying lime days before planting and expecting an instant yield response
  the same season.
- Delegation: "spread lime on the back forty" — employee limes the wrong parcel
  or the wrong rate because no soil-test map was attached to the instruction.

## 1.7 Pre-plant field state checks nobody did

- Planting into a field still carrying the previous crop's disease/volunteer
  pressure with no stale-seedbed or burndown reasoning.
- Ignoring tile-intake blockages / ditch backups in spring, then planting into
  standing water patches.
- Forgetting field-entrance grading/gravel — the planter and trucks cannot get
  in without tearing the lane up, losing a planting day.
- Not walking fences/ditches before the season, so the first sprayer pass finds
  the brush-choked corner that breeds the season's weeds.
- Owner-operator version: doing all of the above at 11 pm in the rain because
  "we plant tomorrow", compounding every error with fatigue.

---

# PART B — WHAT TO DO (best practice: soil, tillage & field prep)

The mirror image: the disciplined routine that captures every bonus and
avoids every penalty above. Maximum success = fit soil + right tool + right
order + verified result.

## B1.1 Match crop to field, and know every field

- Soil-test every field (one 15-core composite per 20 ac or fraction) and keep
  a live map: soil class, pH/lime status, P/K, drainage, stone pressure,
  `plow_required_next` flags, weed/disease history.
- Put high-input crops (corn, potatoes, sugar beets) on your best-drained,
  highest-class ground; relegate C/flood-prone parcels to oats, covers, or
  forage.
- Rotate: follow corn with soybeans for the ~23 lb N credit and disease break;
  never stack corn-on-corn without budgeting the extra N and disease plan.
- Respect `plow_required_next` after root crops — schedule the inversion pass
  before anything else is booked on that field.
- Size ambition to fleet: do not plant acres the starting shed cannot cover
  in-window; expand acres only with machine/contractor capacity secured first.
- Delegation done right: name the field ID, the implement, the pass order and
  the fit rule ("Field 4, field cultivator, only if soil crumbles in the fist —
  call me with a photo before you start").

## B1.2 Till only when fit, only what is needed

- The fist test every time: till and travel only when soil crumbles, never when
  it smears (wet) or powders (dust-dry). One fit day beats three unfit passes.
- Minimum effective tillage: cultivator where it suffices, chisel where
  compaction needs it, plough/subsoiler only where residue or pan demands it.
- Till on contour, not up-and-down slope; leave buffer strips at ditches and
  watercourses.
- Keep a stale-seedbed/burndown option in the plan for weedy or volunteer-heavy
  ground instead of burying the problem with steel.
- Log every pass (field, implement, date, conditions) — the record that proves
  diligence at inspection and explains emergence later.
- Owner-operator rule: the planting date never overrules the fitness test. A
  day waiting for fit soil is cheaper than a season farming compaction.

## B1.3 Beat compaction systematically

- Controlled traffic: fixed tramlines, lightest capable tractor for the job
  (75 hp utility beats 300 hp on soft ground), loaded trucks/tankers kept to
  dry lanes and headlands.
- Set tyre pressures and ballast for field work (low/slack in the field, road
  pressures only on road); check the chart, not your memory.
- Never haul the heaviest loads across the wettest field first — drain, then
  sequence light soils before heavy ones.
- Keep manure/slurry off saturated ground even when storage is tight; the
  alternative is booked spreading capacity or emergency storage, not ruts plus
  a violation.
- Delegation done right: give the driver the route on the map ("enter at the
  north gate, run the east tramline, no crossing the low corner") — not just
  the destination.

## B1.4 Stones: pick, then roll, then plant

- Walk or survey stone pressure before root crops; book the stone picker as a
  scheduled pass, not a rescue.
- Pick large stones first; roll only for small stones and seedbed firming —
  never use the roller to hide what the picker should have removed.
- Clear picked stone to the crusher/debris route with time and fuel costed; on
  tiny acreage, price whether the pass pays before booking it.
- Keep knives/discs sharp and check for stone damage after every stony pass.

## B1.5 Capture the bonus ladder in order

- Stubble crops first: mulch the residue (+2.5%) *before* any cultivating
  pass, inside the closing window.
- Incorporate lime first where needed (see file 03), then till, then plant,
  then roll post-sowing inside its window (+2.5%) — order is the bonus.
- Roll when soil is fit (firm, not capped): fine seedbed for canola/alfalfa/
  clovers, firm seed-to-soil contact for cereals, small stones pressed, not
  smeared.
- Match finish to seed size: fine, firm and level for small seeds; coarser is
  acceptable for large-seeded corn/beans.
- Verify with a spade and a boot-print, not from the cab: dig the seed zone on
  the first pass and confirm structure before committing the whole field.

## B1.6 Pre-season field readiness sweep (the unglamorous guarantee)

- Early spring: walk every fence and ditch, clear tile intakes/culverts, grade
  field entrances and lanes, fix gates — before the planter needs them.
- Confirm access for the heaviest axle (fertilizer truck, grain cart) in spring
  conditions, not August memory.
- Brush-cut the weedy corners and non-crop areas (a legal duty) so they do not
  seed the season.
- Hold a 15–30% overhead hour reserve in the schedule (see file 10) so this
  sweep actually happens instead of being deferred into harvest breakdowns.
