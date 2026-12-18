# Stage 3 — Training system and crop load

**Verdict: fully functional.** Evidence class: `source-verified`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `TRAINING_SYSTEMS`/`TRAINING_SYSTEM_FACTORS` published in `engine/perennial-blocks.ts:233–252`; `establish_perennial_block` schema admits both spellings; `thin_perennial_fruit` schema requires `cropLoadPct`. |
| Reachable | Pass | No hidden prerequisite; training validated at establishment, load set during thinning window. |
| Executed | Pass | `#thinFruit` validates finite 0..100 then window then once-per-year then cash; `#applyBlockWork` posts once. |
| Effective | Pass | `costFactor` changes establishment cost and structure resale; `yieldFactor` changes harvested quantity; over-target load reduces `perennialBlockFactor`. |
| Observable | Pass | `get_perennial_status` publishes training factors, `cropLoadPct`, `targetCropLoadPct`; tool result echoes `expectedWindow`/`windowOpen`/`nextOpenDay`. |
| Settled | Pass | One `labor`/`cash` posting per thin. |
| Repeatable | Pass | `lastThinYearIndex` blocks a second thin in the same year; guard paths leave state unchanged. |

## Complete trace

- **Training systems:** `TRAINING_SYSTEMS = ['open_center','vertical_shoot','pergola','spur_pruned']`
  and `TRAINING_SYSTEM_FACTORS` (242–252) = open_center 1/1, vertical_shoot 1.08/1.05,
  pergola 1.15/1.18, spur_pruned 0.96/0.92 (yield/cost). `isTrainingSystem` (269–271)
  gates establishment.
- **Cost path:** `perennialBlockValueCents` reads `costFactor` (285); both the ledger cost
  and the structure resale use that value (435, 486).
- **Yield path:** `harvestBlock` reads `yieldFactor` (1005–1007) and multiplies
  `acres × yieldLbPerAcreAtBearing × qualityFactor × yieldFactor` (1008–1016).
- **Thin tool:** `thin_perennial_fruit` (registry 296–357), order 146.8, domain `field_work`,
  phase `M/A/E`; schema requires `fieldId`/`field_id` and `cropLoadPct` (number);
  `REQUIRED_TOOL_ARGS.thin_perennial_fruit` mirrors both (registry.ts:593).
- **Handler:** `numberArg(input,'cropLoadPct', NaN)`, owner-hour gate (2 h), calls
  `thinFruit`; success charges hours; failure returns `state` unchanged plus the window
  disclosure.
- **Engine:** `thinFruit` (`engine/perennial-blocks.ts:566–609`) rejects non-finite or
  `<0`/`>100`, rejects days outside `thinStartDay..thinEndDay` (peach 90–150) via `inWindow`
  (355–357), rejects `lastThinYearIndex === clock.yearIndex`, checks cash, then writes
  `{ lastThinYearIndex, lastThinDay, cropLoadPct: Math.round(cropLoadPct) }` through
  `applyBlockWork` (612–645) with a single `labor`/`cash` posting.
- **Overload penalty:** `perennialBlockFactor` (1484–1487) applies
  `factor *= 1 - min(0.25, (load - target) * 0.005)` when `load > target`. `load` is read
  from the persisted `block.cropLoadPct` — there is no bypass flag and no caller-supplied
  load at harvest. A caller can choose a lower load (which simply earns no overload
  haircut), but cannot suppress the penalty for a given stored load.
- **Observation:** `perennialBlockView` (1524–1602) surfaces `cropLoadPct`,
  `targetCropLoadPct` and the next tool; `get_perennial_status` publishes the training
  yield/cost factors.
- **Invariants:** persisted crop load bounded 0..100 (`invariants-extra.ts:537–538`).
- **Evidence class:** source-verified. No runtime probe.
