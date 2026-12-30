# Stage 3 — Feasibility

**Question.** Does `checkIrrigationFeasibility` refuse a pass whose litres exceed discounted
capacity, with a specific enabling tool?

## Verdict

**Yes — refusal is live at order time, named, and leaves state untouched; pre-existing
orders are clamped and disclosed at settlement.** Evidence: `runtime-probed` (seed 1),
`source-verified`, `doc-verified`.

## Runtime evidence (seed 1, domestic well, 40 acres)

`wellCapacityMm` (`src/farmbench/engine/water-rights.ts:366`) turns 138 LPM at 0.65 pump
efficiency into:

- severity 0: **1.22762 mm/day** (10,172 L/day / 40 acres)
- severity 1: **0.92071 mm/day** (7,629 L/day / 40 acres, the 25% well cut from
  `waterSourceDroughtAvailability` in `src/farmbench/catalog/water.ts:74`)

Dispatcher `irrigate_field`:

| Call | Result |
|---|---|
| high drought, `mm: 1` | `WELL_CAPACITY_EXCEEDED`, `remainingCapacityMm: 0.920714651346658`, `suggestedMm: 0.92`, `enablingTool: 'irrigate_field'`, remedies `reduce_mm` / `split_across_days` / `end_drought` |
| high drought, `mm: 0.5` | `OK` → work order `WO-001` (`active`) |
| no drought, `mm: 1` | `OK` → work order `WO-001` (`active`) |

After the refusal, `water.irrigationEvents` is still length 0 — no state mutation, no
settlement. The same pass on the same valid 25 ML right is accepted without the event, so a
valid right can still be refused irrigation solely because of the drought discount.

The gate lives in `checkIrrigationFeasibility` (`src/farmbench/engine/water-rights.ts:718`),
runs before permit/well accounting, and is shared by `irrigate_field`, `schedule_irrigation`
and `schedule_fertigation` through
`assertIrrigationOrderGates`
(`src/farmbench/tools/registry/field-work-irrigation-gates.ts:58-76`).

## Clamped settlement

A work order created before the drought (1.0 mm) is not stranded: at completion the
settlement recomputes the discounted capacity and caps delivery
(`applyIrrigateCompletion`, `src/farmbench/engine/water-rights.ts:1784-1803`). The probe
settled `WO-CLAMP` under a severity-1 event:

- delivered depth **0.92071 mm**, not 1.0 mm
- `IRRIGATION_CAPACITY_CLAMPED` notice ("requested 1.00 mm but only 0.92 mm was
  deliverable; applied 0.92 mm")
- one `utilities`/`cash` posting of 5 cents for the delivered 0.14904 ML
- one irrigation event recorded with the same energy (`0.4127 kWh`) and cost

Doc anchor: [[lat.md/land-water.md#Water rights]].

## Caveat — stale unit test

`tests/unit/water-fixes-tariff-observation.test.ts:136-160` fails in the current tree. Its
fixture uses a **surface** right (`sourceType: 'surface'`, reliability 75%) and expects a
severity-1 event to leave 0.75 × capacity. The current source-graded surface cut takes
availability to 0 at severity 1 (`catalog/water.ts:74-78`), so
`remainingCapacityMm` is 0 and the assertion at line 158 misses by 20.02 mm. The 0.75
discount is the well rule and is correct for `sourceType: 'well'` (proved by
`tests/unit/engine/water-rights.test.ts` and by this probe). Fix the fixture expectation
(F-05).

## How to fix

- Update the WF-08 fixture to use a `well` source for the 0.75 assertion, or assert the
  surface cut goes to 0 at severity 1.
- Optionally add `capacityBasis: 'well' | 'surface' | 'reclaimed'` to the refusal payload so
  the agent can see why the cap moved.

