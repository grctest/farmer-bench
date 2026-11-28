# Stage 4 — Plant

`src/farmbench/engine/crop-zones.ts#plantZone` is a single-zone mutator invoked after `planPlantFanout`; `src/farmbench/engine/crop-zone-commit.ts` holds the committed work-order path (`plantZone` commit). `[SOURCE]`

## `--seed 1` probe [RUNTIME]

`planPlantFanout` on the seeded realism field returned one `ok:true` line for `Z-01`; the tool path books a per-zone plant order through `tools/registry-work-order-planting.ts:1581`. The seeded field had no mature stand, so no harvest lot was observed in this re-run.

## Verdict

PASS on single-zone targeting and fanout; the exactly-once protection downstream is the commit bit checked in `zone-commit.ts:74` (stage 7). `bun test tests/unit/engine/crop-zones.test.ts` → 12 pass / 0 fail. `[RUNTIME][ARTIFACT]`
