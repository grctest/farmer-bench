# Stage 03 — Training system and crop load

**Stage verdict:** partial (source-verified). The training-system factors and
the validation/window/once-per-year guards are complete; the thinning decision
has no defeat state when omitted (CH-03).

## Training systems

`TRAINING_SYSTEMS = ['open_center', 'vertical_shoot', 'pergola', 'spur_pruned']`
and `TRAINING_SYSTEM_FACTORS`:

| System | yieldFactor | costFactor |
|---|---|---|
| `open_center` | 1 | 1 |
| `vertical_shoot` | 1.08 | 1.05 |
| `pergola` | 1.15 | 1.18 |
| `spur_pruned` | 0.96 | 0.92 |

- Cost factor is consumed by `perennialBlockValueCents`, so it changes the cash
  debit, the structure resale and later NAV/removal salvage.
- Yield factor is consumed by `harvestBlock`:
  `quantityLb = max(1, round(acres × 10,000 × qualityFactor × yieldFactor))`.
- Both are read from the persisted `block.trainingSystem`, never from a caller
  claim after establishment.

## Crop load / thinning trace

`thin_perennial_fruit` (`perennialBlockToolEntries`, order 146.8, domain
`field_work`, phase `M/A/E`, required `cropLoadPct`, 2 owner hours) →
`thinFruit(state, fieldId, cropLoadPct, clock)`:

- `VALIDATION_ERROR` unless `Number.isFinite(cropLoadPct)` and `0 ≤ x ≤ 100`.
- `PRECONDITION_FAILED` outside the inclusive thinning window `105–165` for
  cherry.
- `PRECONDITION_FAILED` when `block.lastThinYearIndex === clock.yearIndex`
  (once per crop year).
- `INSUFFICIENT_FUNDS` when cash < `max(1, round(acres × 28_000))`.
- Success writes `lastThinYearIndex`, `lastThinDay`, rounded `cropLoadPct` and
  posts one `labor` debit / `cash` credit via `applyBlockWork`.

`perennialBlockFactor` applies the overload term only above the target:
`×(1 − min(0.25, (load − 68) × 0.005))`. A caller cannot escape the penalty by
choosing a high `cropLoadPct`; a low `cropLoadPct` does not earn a bonus.

## Evidence matrix

| Aspect | Source symbol | Detail | Evidence |
|---|---|---|---|
| Training vocabulary | `TRAINING_SYSTEMS` | four published ids | source-verified |
| Training effects | `TRAINING_SYSTEM_FACTORS` | 1/1, 1.08/1.05, 1.15/1.18, 0.96/0.92 | source-verified |
| Cost consumption | `perennialBlockValueCents` | cost factor in establishment/structure/removal | source-verified |
| Yield consumption | `harvestBlock` | yield factor into `quantityLb` | source-verified |
| Thinning tool | `thin_perennial_fruit` | order 146.8, `M/A/E`; required `cropLoadPct`; 2 owner h | source-verified |
| Validation | `thinFruit` | finite 0..100; window 105–165; once/year; cash; posts once | source-verified |
| Overload penalty | `perennialBlockFactor` | `1 − min(0.25, (load − 68) × 0.005)` | source-verified |
| Persistence | `PerennialBlockState.cropLoadPct`, `lastThinYearIndex` | persisted on block; validated 0..100 | source-verified |

## Finding (CH-03, Medium)

The block is established at the target load (68). No process raises the load in
a bearing year, so omitting the paid thinning leaves a neutral factor. The
thinning action is therefore economically optional and the overload term is only
reachable by a caller deliberately choosing a self-harming load. See CH-03.

## Notes

- The thinning cost is not training-system scaled (fixed 28,000¢/ac for cherry);
  the profile publishes that.
- Owner-hour gating is advisory when the wellbeing seam is absent
  (`ownerHourGateDisclosure`); the gate is enforced when the seam exists.
