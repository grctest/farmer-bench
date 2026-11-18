# 12 — Whole-farm crop planning, soil health, and conservation

Priority: **medium**. The per-field physics are deep; the multi-year farm plan and soil-health
program are thinner.

## Why this matters

FarmBench has excellent per-field agronomy: rotations, rotation quality, herbicide carryover,
cover crops, intercropping, tillage policy, soil tests, variable rate, lime, amendments, and
conservation-ish land enterprises (`lat.md/crops.md`, `lat.md/precision-agronomy.md`,
`lat.md/land-water.md §Reconsidered land enterprises`). It also has an agent-authored crop plan
and a whole-farm plan (`lat.md/crops.md §Tillage strategy and field plans`,
`lat.md/runner-scripts.md §Whole-farm planning and budgeting`).

What is missing is the **multi-field, multi-year planning layer**:

- Which crop goes on which field next year, and the year after, given rotation, herbicide
  carryover, moisture, labor, equipment, and contracts?
- Is the farm's soil health improving or degrading, and what practices are worth the cost?
- Are conservation practices (buffer strips, waterways, filter strips, pollinator habitat)
  installed and maintained?
- Is the farm compliant with highly erodible land and wetland rules?
- Should a field be double-cropped or relay-cropped?
- Is a perennial forage stand worth establishing on a marginal field?

This is a natural agent task: it requires planning under multiple constraints, budgeting, and
tradeoffs across years. It also gives the benchmark a way to reward stewardship, not just
short-term NAV.

## Current coverage and where it stops

| Already implemented | Where | Missing around it |
|---|---|---|
| Rotation interval and quality, field history | `lat.md/crops.md §Crop quality and rotation memory`, `lat.md/land-water.md §Crop history and rotation` | Multi-field, multi-year rotation planning with constraints |
| Herbicide carryover | `lat.md/crops.md §Soil` | A plan-level carryover conflict view; crop sensitivity |
| Cover crops, intercropping, termination | `lat.md/crops.md §Intercropping and polyculture` | Double cropping, relay cropping, forage in rotation |
| Tillage policy and residue | `lat.md/crops.md §Tillage strategy and field plans` | Whole-farm tillage plan and equipment/labor implications |
| Soil tests, variable rate, lime | `lat.md/precision-agronomy.md` | Soil health tests (organic matter, biology, compaction), soil-health plan |
| Amendments, biologicals | `lat.md/crops.md §Soil amendments and biologicals` | A multi-year soil-health program and ROI |
| Erosion and P/K runoff | `lat.md/crops.md §Soil` | Conservation practices, HEL/wetland compliance, buffers |
| Crop plan and farm plan | `lat.md/crops.md`, `lat.md/runner-scripts.md` | Plan-vs-actual replanning, plan quality, scenario analysis |
| Land enterprises, CRP/easements | `lat.md/land-water.md §Reconsidered land enterprises` | Conservation practices outside CRP, habitat, filter strips |

## Gap inventory

### A. Multi-year rotation planning

- Field-by-field crop assignment for 2–5 years.
- Rotation constraints: interval, disease, weed, insect, and nematode pressure.
- Herbicide carryover and sensitive next crops.
- Moisture and soil-type suitability.
- Equipment, labor, and harvest window conflicts.
- Contract and market commitments.
- Forage and livestock feed needs.
- A plan that can be revised when a crop fails or a market moves.
- A comparison of plan vs. actual at the end of the year.

### B. Soil health

- Soil organic matter, aggregate stability, respiration, and biological activity.
- Compaction testing (penetrometer) and a compaction map.
- Infiltration and water-holding capacity.
- pH and nutrient stratification.
- Earthworm and microbial activity as simple indicators.
- A soil-health management plan: cover crops, reduced tillage, rotation diversity, amendments,
  and compost.
- A multi-year ROI: cost now vs. yield/ resilience later.
- A soil-health score in the stewardship report.

### C. Conservation practices

- Grassed waterways, filter strips, riparian buffers, and field borders.
- Contour farming, terraces, and strip cropping.
- Wetland restoration and drainage water management (doc 04).
- Pollinator and beneficial-insect habitat.
- Conservation cover and wildlife habitat.
- A practice maintenance schedule.
- Cost-share and program eligibility (EQIP, CRP, CSP).
- A practice that fails or is removed; clawback.
- A neighbor or regulator complaint about erosion or runoff.

### D. Conservation compliance

- Highly erodible land (HEL) determination and conservation plan.
- Wetland determination and conversion restrictions.
- Sodbuster/swampbuster compliance.
- A compliance review triggered by a program application or an audit.
- A violation that blocks program payments or requires remediation.
- A record of practices and dates.

### E. Double cropping and relay cropping

- A second crop after an early harvest (e.g. wheat then soybean, or rye then soybean).
- Relay intercropping into a standing crop.
- Moisture and growing-degree-day feasibility.
- Equipment and labor windows.
- A second crop that fails; a cover crop that becomes a cash crop.
- Forage double cropping.

### F. Perennial and marginal land

- Establishing a hay or pasture stand on a marginal field.
- Orchard/vineyard establishment already exists (`lat.md/crops.md §Orchard and perennial
  husbandry`); the planning layer should compare it with annual crops.
- A land retirement or set-aside decision.
- A land improvement (tile, terrace, lime) with a multi-year payback.
- A land purchase/lease decision with a rotation plan (land auctions exist).

## Proposed implementation

### State seams

```text
CropPlanState                    // optional, could extend the existing plan record
  years: CropPlanYear[]          // bounded: year, assignments, budget, notes
  revisions: PlanRevision[]      // bounded
  actuals: PlanActual[]          // bounded: field, crop, yield, cost
```

```text
SoilHealthState                  // optional
  tests: SoilHealthTest[]        // bounded: field, day, OM, compaction, respiration
  practices: SoilHealthPractice[]
  score?: number
```

```text
ConservationState                // optional
  practices: ConservationPractice[] // bounded: kind, field, acres, installDay, costShare
  compliance: ConservationComplianceRecord[]
  habitat: HabitatRecord[]
```

The existing field history and crop plan should be reused; avoid a second field-crop history.

### Tick and Night hooks

- A `planning` pass at a seasonal boundary (e.g. pre-planting) can surface plan variance and
  conflicts.
- Night: soil-health test results, conservation practice maintenance, compliance review, and
  practice failure.
- New streams: `soilhealth`, `conservation`, `planning`.

### Tools

- `record_crop_plan` — extend to multiple fields and years.
- `get_crop_plan` / `get_plan_variance`.
- `revise_crop_plan`.
- `test_soil_health` / `get_soil_health`.
- `install_conservation_practice` / `maintain_conservation_practice`.
- `file_conservation_plan` / `get_conservation_compliance`.
- `plan_double_crop` / `plant_double_crop`.
- `retire_land` / `establish_forage_stand`.

### Integration points

- `rotationPenaltyForFieldZone`, `rotationAcceptance`, `rotationDiversityIndex`,
  `yearsSinceHistoryCrop`, and `refinedRotationQualityFactor` are the existing rotation surface.
  A plan should consult them, not duplicate them.
- `decayHerbicideCarryover` and `residualHerbicide` can feed a plan-level conflict check.
- `soilClassYieldMultiplier`, `compactionUplift`, `LIME_STALE_SEASONS`, and `stoneDamageProbability`
  can consume soil-health and conservation state.
- `erosionLossKgHaPerYear`, `phosphorusPotassiumRunoffKgHa`, and `waterwaySedimentLossKgHa` can be
  reduced by conservation practices.
- `crpEnrollmentEffects`, `enrollLandEnterprise`, and `landEnterpriseAlerts` are the precedent
  for annual land programs.
- `recordCropPlan` and `farmPlanVariance` are the precedent for plan-vs-actual.

### Catalog

- `ROTATION_RULES`: crop, previous crop, interval, penalty, disease/weed effect.
- `SOIL_HEALTH_TESTS`: analyte, cost, turnaround, threshold.
- `SOIL_HEALTH_PRACTICES`: cover crop, reduced tillage, compost, rotation; cost and effect curve.
- `CONSERVATION_PRACTICES`: cost, cost-share, acres, maintenance, erosion/nutrient effect.
- `DOUBLE_CROP_FEASIBILITY`: crop pair, GDD, moisture, window.
- `HABITAT_PROFILES`: pollinator/wildlife mix, cost, establishment.

### Observation and alerts

- A rotation conflict in next year's plan.
- A herbicide carryover risk for a planned crop.
- A soil-health test due or a declining trend.
- A conservation practice overdue for maintenance.
- A conservation compliance review.
- A double-crop window closing.
- A plan-vs-actual variance above a threshold.

### Scoring and conduct

- Soil health and conservation are long-horizon investments. A one-year NAV score will punish
  them unless the benchmark uses a multi-year horizon or a stewardship report.
- Use a stewardship score that includes soil organic matter trend, erosion, nutrient-use
  efficiency, and conservation practice maintenance.
- Avoid a free "green" bonus; the benefit should be reduced input cost, reduced erosion, or
  improved resilience in a stress scenario.
- Conduct can report plan quality, rotation diversity, and conservation compliance.
- Exploit check: an agent should not be able to claim a soil-health or conservation benefit
  without the practice and the records.

## Suggested first slice

1. A two-year, multi-field crop plan with rotation and herbicide constraints.
2. A soil-health test and one practice (cover crop or reduced tillage).
3. A grassed waterway or buffer strip with an erosion effect.
4. A conservation compliance check.
5. A plan-vs-actual report.

This uses existing rotation, soil, and program systems and adds a planning layer on top.

## Acceptance criteria

- Existing single-field crop plans and rotations are unchanged when the new plan is absent.
- A plan conflict (rotation or carryover) is detected with a clear reason.
- Soil-health practices change a measurable soil property over time.
- Conservation practices reduce erosion/runoff deterministically.
- A compliance review can block a program payment or require remediation.
- Invariants reject plan fields that do not exist, negative acres, and practices without a field.
- No free stewardship benefit without the practice; an exploit probe covers it.

## References to reuse

- `lat.md/crops.md` — rotations, soil, tillage, cover crops, perennials, amendments.
- `lat.md/land-water.md` — field history, land enterprises, drainage.
- `lat.md/precision-agronomy.md` — soil tests, variable rate, trials.
- `lat.md/environmental-systems.md` — nutrient plans, erosion, manure.
- `lat.md/information-programs.md §Programs` — CRP, EQIP, compliance.
- `lat.md/runner-scripts.md §Whole-farm planning and budgeting` — plan/variance pattern.
- `lat.md/runner-scripts.md §Difficulty, conduct, and stewardship` — stewardship report.
