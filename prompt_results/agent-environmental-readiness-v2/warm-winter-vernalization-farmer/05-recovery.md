# 05 — Recovery (replant, switch to a spring crop, settle one cash outcome)

**Question.** Can the agent replant or switch to a spring crop after the failed
winter, and does the year settle one real cash outcome?

**Evidence class:** `runtime-probed` (seed 1, public dispatcher), `source-verified`,
`doc-verified`.

## Replant after a failed stand

A failed zone stand can be replanted. `plant_field` on the failed stand is accepted
on the zoned path and creates a new plant work order (`WO-002`, status `active` in
probe 05); on the whole-field path a `REPLANT_REQUIRED` advisory with replant
economics is returned when `replant: true` is omitted
([registry-work-order-planting.ts](/workspace/farmer-bench/src/farmbench/tools/registry-work-order-planting.ts:890)).

## Switching to a spring crop after a stalled winter

- **This is blocked.** `terminate_crop` on a winter-wheat zone stand that is
  `stage: 'vegetative'` (chilling short -> belief it is stalled) returns
  `NOT_A_COVER`: *"termination requires a failed stand or a bankable cover crop"*
  ([registry-work-orders.ts](/workspace/farmer-bench/src/farmbench/tools/registry-work-orders.ts:232)).
  The agent cannot clear a stalled (not failed) winter stand to sow corn or
  soybean in the same year.
- By contrast, `plant_field { cropId: 'corn', replant: true }` on a `failed`
  winter-wheat stand returns `OK` and books the corn planting (`WO-002`, probe 05).
- In the shipped 365-day year the overturned calendar also forces the switch to be
  a **same-season** switch: the next spring is year 1 (outside the scored year).
  Only a genuinely failed (frost/hail/drown/heat) stand can be replaced.

## One real cash outcome

The public harvest/sale chain settles real cash once the agent has a mature stand:

- probe 05: mature corn zones (`Z-01` 1 603 bu at 641 200 c, `Z-02` 1 234 bu at
  493 600 c) → `sell_spot` on `L-F-001-Z-01-corn-Y0` → `OK`, cash
  `10 000 000 → 10 639 597` (**+639 597 c**).
- The `sell_spot` tool is evening-only (`phase: 'E'`), and a morning call returns
  `PHASE_NOT_ALLOWED` with `enablingTool: 'advance_one_day'` — the agent must time
  the sale phase.
- Hidden gotcha: `sell_spot` rejects grain above the severe moisture gate
  (`ELEVATOR_REJECTED` at 24 % for corn, enabling `manage_storage dry_batch`). A
  harvest in this probe with `harvestZone` produced dry (`moisturePct: null`)
  lots; a real wet harvest would need drying before it can settle.

## What is broken or missing

- **F-03 (High):** A chilling-stalled winter-wheat stand cannot be terminated,
  so a warm-winter farmer cannot choose to cut losses and switch to a spring crop.
- **F-09 (Low):** the `REPLANT_REQUIRED` advisory that the whole-field planting
  path returns is bypassed by the zoned path (`createZonedPlantingWorkOrder`),
  which silently accepts the replant without the economics readout.
- **F-02 (High, repeated):** the recovery year cannot contain a winter-wheat
  harvest because the harvest window is year-offset (`year_offset: 1`), so the
  only in-year cash outcome is a non-winter crop.

## Fix

- Extend `terminationAllowedForStand`
  ([registry-work-orders.ts](/workspace/farmer-bench/src/farmbench/tools/registry-work-orders.ts:232))
  to allow terminating a vernalizing stand once it is diagnosed chilling-short
  (e.g. `vernalizationIncluded === true && !satisfied` past a cutoff day), and
  return an explicit `TERMINATE_REASON`/enabling tool.
- Apply the `REPLANT_REQUIRED` economics gate on the zoned planting path too.
- If the 365-day year must support winter wheat, add a same-year spring-crop
  fallback or a horizon guard at planting.

## Evidence

- Probe: [`probes/probe-05-recovery.seed1.ts`](probes/probe-05-recovery.seed1.ts)
  → [`probes/probe-05-recovery.seed1.out`](probes/probe-05-recovery.seed1.out).
- Source: `registry-work-orders.ts#terminationAllowedForStand`,
  `registry-work-order-planting.ts` (zoned plant path), `markets-tool-sell-spot.ts`,
  `harvest.ts`.
- Docs: `lat.md/crops.md#Planting timing and weather losses`,
  `lat.md/crops.md#Yield and harvest`.
