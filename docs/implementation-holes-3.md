# Implementation Holes, Round 3 — Can the AI Be a Good or a Bad Farmer?

**Date:** 2026-11-09
**Scope:** committed tree including the Round-1 and Round-2 passes. Question asked
this round: for each crop and each animal, can the agent's *skill* matter — good
vs bad decisions, ethical vs corner-cutting play — and where the simulation
answers back (dead crops, dead animals, fines, inspections, dockage)?
**Method:** per-enterprise walk of tools → engine → tick, verified by reading
code (not by the ledger's word for it). Gaps are mechanics gaps, not calibration.
**Short answer:** the agent can now succeed or fail at the *daily chores* of
every enterprise, but almost nowhere can it be *good* — excellence has no
mechanics to express itself through, and badness is mostly either impossible
(blocked at the tool) or free (never detected). Farming skill, as opposed to
farming activity, is still largely unimplemented.

## Implementation status (2026-11-09)

The Round-3 mechanics pass is now implemented behind the proposals in §6, with
`tests/unit/engine/round3-holes.test.ts` as the acceptance suite:

- **Built:** fertilizer-burn quality loss; drought-kill and flowering-heat kill
  gates with `deathCause` and scripted termination/replanting; allow-with-fine
  spray label cuts (over-rate, wind drift, bloom) plus harvest PHI sample-grade
  dockage, resistance and phytotoxicity; `scout_field` IPM threshold reporting;
  flagged half-efficacy manure in winter/frozen/rain conditions; CRP planting
  breach penalties; confined/range housing with fox raids, density disease and
  cooler failures; 2x/3x milking, missed-milking yield loss, dry-cow cut-off and
  severe-mastitis mortality; soil pH/N acidification, `apply_lime`, compaction,
  spray damage and organic-matter gains; insurance indemnity with planted-acre
  fraud denial; and ledger-vs-filed income-tax audits.
- **Still calibration/open:** full application-label enforcement (buffers,
  inversion, rainfast, plant-back, RUP), P/K burn, slope erosion, dairy
  rebreeding/component pricing/pickup misses, ARC/PLC acreage spot checks, and
  the M13-10 external review. These are narrowed gaps, not missing tool paths.

## 0. The three axes, per enterprise

| Enterprise | Skill expression (good vs bad) | Ethics (cut corners?) | Irreversibility (burn/die?) |
|---|---|---|---|
| Row crops (corn/soy/…) | Timing, variety, seed rate, spray — all live | Label violations impossible (unwired) | Frost/drown/hail kill; drought/heat/pests never kill; no fertilizer burn |
| Small grains | Same as row crops + wheat vernalization | Same as row crops | Same as row crops; no lodging loss |
| Potato / sugar beet | Generic plant/harvest only | Same as row crops | Same as row crops; no blight, curing, or sugar content |
| Pumpkin / dry bean | Pollination matters; rest generic | Same as row crops | Same; no fruit-set failure mode |
| Alfalfa / cover | Multi-cut works; termination grants N | Same as row crops | Perennial expiry only; no stand aging/thinning |
| Layers / broilers | Feed/water/bedding/health matter | Free-range vs confinement unmodeled; no density disease | Starvation/neglect only; no predators, no heat kill |
| Beef / feedlot / swine / sheep | Feed/water/health + weight gain matter | No welfare dimension at all | Same thin mortality; no disease outbreaks |
| Dairy | Lactation/SCC/mastitis/TMR matter | Antibiotic milk blocked at collect; no residue testing beyond withdrawal clock | Mastitis never kills; no dry-off economy |
| Bees | Mites/queen/feed/placement matter | Spray drift penalty exists nearby but no bee-hazard link | Colony loss works (queenless/mites/winter) |

## 1. Crops, one by one

### Row crops (corn, corn_early, soybean, sorghum, sunflower, canola)
What the agent *can* modulate: planting date (timing slopes), variety
(`corn-95/105/115rm`, soybean MG with GDD/yield/cold/drought/disease traits),
seed rate (population factor), soil N/P/K (fertilizer + manure + MRTN guidance),
spray vs weeds (pest quality), irrigation (drought shield), harvest timing
(moisture, grade, mycotoxin dockage), marketing (spot/forward/HTA/basis/min-price,
futures, elevator slots). This is the most complete skill surface on the farm.
What it *cannot* do wrong, because nothing bad happens:
- **Over-fertilize.** Uptake is `min(demand, available)` and sufficiency
saturates at 1 (`crop-nutrients.ts`). Excess N sits in the pool (leaching is a
loss term, not a penalty). There is no burn, no lodging from excess N, no
yield or quality punishment for 3× rates — the user's core example does not
exist. The "bad farmer" Titanium-spreads-everything strategy is strictly
dominant: nutrients can only help.
- **Drought at seedling.** `waterQuality = 1 - waterStress` degrades the daily
integral continuously; there is no seedling-death gate. A crop can sit at ~0
quality all season and still must be harvested or terminated. The user example
(dry spell kills emergence → replant) is half-built: replanting works
(`terminate_crop` clears any stand), but the stand never actually dies of thirst,
so the agent is never *forced* to make the replant call.
- **Spray badly.** Rate/product/wind/PHI/buffer logic exists in
`application-constraints.ts` but has **zero callers** in tools or scheduler:
any registered chemical at any rate in any weather works identically (only the
`sprayer_applicator` cert is checked, at activation). Drift, bee kill,
rainfast wash-off, and resistance are all absent (HM-14/HM-31).
- **Heat.** `heatStressFactor` trims quality; `floweringHeatFactor` and
`greenSnapFactor` exist but are uncalled — no pollen-blast failure, no
snapped-corn loss, no wind field in the weather path that matters (`windMs`
is generated and ignored).
- **Lodge.** `lodgingLossFactor`/`lodgingStressFactor` are defined and never
called; a flat stand yields the same as a standing one.

### Small grains (winter_wheat, oats, barley)
Everything above, plus: wheat vernalization + photoperiod *is* wired
(`agronomy.ts` chilling/day-length), wheat can cross the year boundary, and
straw residue → baling → bedding closes a real loop. Missing per-crop:
lodging (the classic small-grain failure), sprout/mycotoxin grading beyond the
generic moisture dockage, malting specs for barley, nurse-crop behavior for oats.
No snow cover — winter kill is a hardiness threshold, not a snow×cold interaction.

### Potato and sugar beet
Generic plant/harvest entries with catalog windows and beet co-op contracting.
Nothing potato-specific (seed pieces, hilling, blight, skin set/curing, storability)
or beet-specific (topping, sugar content, tare/dirt) exists. A potato crop is a
corn crop with different numbers: the agent's potato skill is indistinguishable
from its corn skill.

### Pumpkin and dry bean
Pumpkin is the one crop where biology bites: pollination sensitivity 1.0 with a
`required_hives_per_acre` gate, so hive management is real pumpkin skill. No
fruit-set/abortion dynamics, no storage rot. Dry beans are generic (no blight,
no harvest shatter beyond the shared moisture coupling).

### Alfalfa and cover_mix
Multi-cut works mechanically (perennial stand resets to `planted` each cut;
4-year expiry). Missing: establishment-year yield penalty, stand aging/thinning,
winter-kill of stands, cutting-timing vs quality tradeoffs (no NDF/protein —
hay is not even a product; alfalfa harvests generic tons). Cover terminates for
an N credit, which is the only rotation effect in the engine.

## 2. Animals, one by one

### Layers and broilers: the confinement question with no confinement
Feed, water, bedding, health, starvation mortality, and egg collection all work.
What does not exist:
- **Housing choice.** The catalog strings say "coop + range" vs "brooder/pen",
but no tool, structure, or state distinguishes free-range from confinement.
- **Density disease.** Mortality is a flat 5%/yr + thermal + starvation; 60 birds
and 1,500 birds have identical per-bird outcomes. No vent-pecking, no
coccidiosis-from-litter, no upside to low density and no penalty for stacking to
the cap.
- **Predators.** Foxes/raccoons do not exist; "free-range healthier but riskier"
has neither half. There is no wildlife event touching poultry (new `wildlife`
event trims generic livestock product 10%, not eggs or birds).
- **Broiler batches.** No age cohorts: `buy_livestock` adds head, growth tracks
`avgWeightKg`, processing pays weight-graded carcass — the economics loop
closes, but there is no all-in/all-out, no thinning, no heat-loss event.

### Beef cow-calf, feedlot, swine, sheep: feedlot economics without feedlot risk
Growth curves now accrue weight from feed conversion and processing pays on
dressing percentage — the gain economics are real. Everything else is generic:
no breeding-season management beyond `breed` → +1 head, no calving difficulty
(assist exists but natural birth never fails), no feedlot heat loss or pen
conditions, no sheep shearing event (wool just accrues as product units), no
lambing losses, no swine disease (PRRS-style outbreaks absent). Sheep `sell`
works, but there is no reason to prefer any husbandry style over another.

### Dairy: a lactation curve with no dairy management
Lactation day, peak-yield curve, mastitis incidence with SCC uplift/decay,
withdrawal and SCC>400 blocks at collect, TMR top-dress (+10% for 7 days), and
the parlor gate all work. Missing, each of which is a real dairy skill:
- Milking frequency is fixed at 2× (`dailyMilkKg` supports 3×; no tool chooses).
- No missed-milking tracking (`missedMilkingFactor` uncalled).
- No dry-off economy (`shouldDryOff` uncalled; cows milk past day 305 toward zero
with no rebreeding pressure — calving only resets the clock if the agent bothers).
- Mastitis treatment is any string containing "mastitis" plus a withdrawal clock;
there is no mastitis-antibiotic product, no vet diagnosis step, no culling
decision, and mastitis never kills.
- No cooling failure (tank temp fixed at 3 °C), no hauler pickup miss, no
component (fat/protein) pricing.

### Bees: the most complete animal system, still missing the apiary economy
Mites, queen failure/supersedure, splitting, winter feed, drift, placement, and
colony loss all work. Missing per M8-06 and the plans: honey grades, extraction
labor, dry storage, repositioning, forage calibration, buyer standing, and —
relevant to the ethics lens — no link from the agent's own spraying to bee harm
(drift penalties exist as helpers, unused).

## 3. Ethics: what cheating is possible, and who catches it

| Corner to cut | Possible? | Detected? | Consequence |
|---|---|---|---|
| Over-fertilize (burn risk ignored) | Yes — unlimited rates, no burn | No | None. Strictly optimal to over-apply. |
| Spray against the label (wind/PHI/buffer/RUP) | Yes — constraints unwired, any rate works | No (cert checked; label never is) | None. |
| Manure in winter / on frozen ground / before rain | **No** — blocked at the tool (`PREREQUISITE`/`FROZEN_GROUND`/`RUNOFF_RISK`) | Prevented, not punished | Cannot even attempt. |
| Lie on crop-insurance application (fake acres/APH/price) | Yes — `enroll_insurance` takes agent numbers unvalidated | No | Premiums billed on the lie; see next row. |
| Collect crop-insurance indemnity | N/A — `indemnityCents` has no engine/tool caller | — | Insurance is currently a pure money sink; the rational agent never buys it. Fraud is pointless because payout is impossible. |
| Lie on tax return (state low income) | Yes — `file_tax_return` takes stated income, no books check | No audit exists | Free money. |
| Lie for ARC/PLC base acres | No — acres come from state programs, only election is chosen | — | Honest by construction. |
| Record-or-ignore a spill | Self-reported only; nothing auto-detects | No inspection mechanic | `record_spill`/`contain_spill` exist; unreported spills have no author. |
| Sell untreated milk (mastitis/SCC) | Attemptable — blocked at `collect` | Blocked, not fined | Dumped, no penalty beyond lost product. |
| Underpay workers / skip wages | Wages accrue as payable; quitting not modeled | No | Payable sits unsettled; no strike/quit mechanic (M7-31 open). |
| Skip maintenance until breakdown | Yes — breakdowns fire probabilistically | Self-punishing | Machine condition 0 blocks work until repaired. |
| Neglect animals to death | Yes | Self-punishing | Starvation mortality + health collapse. |

The pattern: **environmental sins are blocked before the act, financial lies are
unverifiable, and husbandry sins punish themselves.** There is no inspector,
auditor, drift complainant, or residue tester anywhere in the loop — the roles
that make "ethical vs unethical" a decision rather than a UI state. (Plan 16
HM-33/HM-34 name exactly this: inspections, audits, traceability.)

## 4. Irreversibility: what can actually die, burn, or break

- **Crops die** of frost (emergence/vegetative), drown-out (saturation ≥ 0.99 at
emergence/vegetative), hail (same stages), and 4-year perennial expiry. They do
**not** die of drought, heat, pests, disease, or over-fertilizer. A zero-quality
stand still costs a full harvest work order or a termination pass.
- **Replanting works**: `terminate_crop`/till clears any stand including failed
ones; the cost is seed + time, correctly. What is missing is the *forcing
function* — most bad seasons degrade rather than kill, so the agent is rarely
compelled to eat the replant cost.
- **Soil has no memory of abuse.** Nutrients persist (good), but there is no
pH movement (lime is buyable, unappliable), no compaction, no erosion, no
organic-matter dynamics that respond to management, no herbicide carryover.
The field the agent ruins is, next spring, the field it started with.
- **Animals die** of starvation/neglect (thin but real), thermal extremes, and
background mortality. They do not die of disease, density, predators, cold
housing, or bad water. Dairy mastitis never kills; bee colonies do die
properly (queenless/mite/winter paths).
- **Structures degrade** only via fire (new) — repair exists. Machines degrade
with use. No decay otherwise.
- **Money dies** in the usual ways (bankruptcy gates intact).

## 5. Can the agent learn to be good? (information and skill discovery)

- `get_variety_ranking` exists (remaining-GDD × frost-risk tradeoff) — the one
place the agent can *reason* about a choice with explicit tradeoffs.
- No scouting tool or report (pest pressure is invisible until yield drops).
- No variety strip trials, no sensors, no soil-probe purchases (HM-19/HM-25).
- No agronomist/vet programs that change outcomes (`get_advice` returns free
canned text and is observe-only per M7-13).
- Manure nutrient content is computed for the agent at apply time — no soil-test
lag or lab noise between action and knowledge beyond the existing soil-test
turnaround.
- In short: the agent can learn prices and weather, but almost no *agronomic*
unknown is both hidden and discoverable. Skill has little left to discover.

## 6. What would close the good-vs-bad gap (ordered, mechanics only)

1. **Fertilizer burn + carryover response.** Excess N past demand cuts quality
(stand burn, possible `failed`), with recovery only via leaching time. Makes
MRTN bands and soil tests matter; creates the replant decision the user asked
for. Mirror for P/K at lower stakes.
2. **Drought/heat kill gates.** Prolonged waterStress≈1 at emergence/vegetative,
and flowering heat above a threshold, should fail stands like frost does —
drought then *forces* the replant-vs-wait call.
3. **Label enforcement with teeth.** Wire `application-constraints` into
`spray_field`/`activate`: wind/PHI/buffer/rate violations either block with
`LABEL_VIOLATION` (current helpers' contract) *or* — better for the ethics
lens — allow with seeded inspection/drift-complaint risk, fines, and standing
hits. Same pattern for manure setbacks near waterways (needs field geometry
or a ditch flag).
4. **Husbandry density + housing choice.** Free-range vs confinement as a real
choice (structures or flags): range = healthier baseline + fox/predator event
exposure; confinement = cap-efficient + density disease curve. Wire
overstocking penalties already in `housing-grazing.ts` to head counts.
5. **Dairy management depth.** 2×/3× milking choice with labor cost, missed-
milking tracking, dry-off + rebreeding economy, mastitis that can kill/cull,
cooling/pickup failure events, component pricing.
6. **Pest IPM.** Scouting reports, thresholds, per-pest pressure, resistance
from repeat chemistry, bee-hazard consequences.
7. **Insurance that pays (then polices).** Wire `indemnityCents` into harvest
settlement; validate APH/acres against state at enroll; add seeded audits with
clawback + standing loss. Until then, remove or disclaim the product — a
benchmark where the rational agent never insures teaches nothing.
8. **Tax/audit and program compliance checks.** Seeded audits comparing filed
vs ledger income; ARC/PLC payment tied to filed acres with spot verification.
9. **Soil memory.** pH response to lime, compaction from wet-field work,
erosion on slope×rain, OM dynamics from manure/cover — so abuse compounds
across the multi-year horizon (HM-01/HM-07).
10. **Calibration + M13-10 review** before any published comparison; every rate
above remains `provisional`/`low-confidence`.

*Evidence index: tool/contract names and `file:line` above, plus
`plans/04-agronomy.md`, `plans/05-livestock.md`, `plans/06-bees.md`,
`plans/08-finance-land.md`, `plans/10-weather-events.md`,
`plans/14-lifecycle-roadmap.md §6`, `plans/16-hard-mode-and-advanced-concepts.md`,
`plans/24-canonical-spec.md`, and `todo/0{1,3,4}-*.md` M-rows.*
