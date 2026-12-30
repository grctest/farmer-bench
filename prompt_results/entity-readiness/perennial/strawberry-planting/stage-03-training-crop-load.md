# Stage 3 — Training system and crop load

## Scope

Verify `TRAINING_SYSTEMS` (`open_center`, `vertical_shoot`, `pergola`,
`spur_pruned`) and `TRAINING_SYSTEM_FACTORS` (1/1, 1.08/1.05, 1.15/1.18,
0.96/0.92) change both yield and establishment cost; `thinFruit` accepts only a
finite 0–100 `cropLoadPct` inside the thinning window (strawberry 90–150) and
once per year; and a caller cannot set a crop load that bypasses the overload
penalty.

## Design intent (docs)

`lat.md/crops.md` L146–148: blocks are established with a training system,
`perennialBlockFactor` applies juvenile-age, pruning, crop-load and biennial
effects, and paid care shares the owner-hour cap. `lat.md/tool-domains.md` L53
notes `training_system`/`cropLoadPct` required-alternative coverage.

## Trace

- **Training systems:** `TRAINING_SYSTEMS` (L233–238) and
  `TRAINING_SYSTEM_FACTORS` (L241–252) in
  `src/farmbench/engine/perennial-blocks.ts`. `isTrainingSystem` (L268–270).
- **Cost effect:** `perennialBlockValueCents` multiplies
  `acres × establishmentCostCentsPerAcre × costFactor` (L278–292). On 40 acres,
  `spur_pruned` (0.92) = 22,080,000¢, `open_center` (1.0) = 24,000,000¢,
  `pergola` (1.18) = 28,320,000¢.
- **Yield effect:** `harvestBlock` multiplies quantity by
  `TRAINING_SYSTEM_FACTORS[trainingSystem].yieldFactor` (L1006–1015).
- **Tool surface (crop load):** `thin_perennial_fruit` (order 146.8, phase
  `M/A/E`), registry L301–360; closed schema requires `fieldId`/`field_id` and
  numeric `cropLoadPct` (L313–358).
- **Handler → engine:** handler reads `numberArg(input,'cropLoadPct', NaN)`
  (L338) and calls `thinFruit(state, fieldId, cropLoadPct, state.clock)`
  (`perennial-blocks.ts` L565–609).
- **Engine validation:**
  - `NO_PERENNIAL_BLOCK` / `UNKNOWN_FIELD` / `UNKNOWN_PRODUCT` guards.
  - `VALIDATION_ERROR` when `!Number.isFinite(cropLoadPct) || cropLoadPct < 0
    || cropLoadPct > 100` (L579–581).
  - `PRECONDITION_FAILED` outside the thinning window
    (`inWindow(clock.day, profile.thinStartDay, profile.thinEndDay)`,
    L582–584; strawberry days 90–150).
  - `PRECONDITION_FAILED` if `block.lastThinYearIndex === clock.yearIndex`
    (L585–587) — once per crop year.
  - `INSUFFICIENT_FUNDS` if `cashCents < round(acres × thinCostCentsPerAcre)`
    (strawberry 18,000¢/acre → 720,000¢ on 40 acres, L588–594).
  - Persists `lastThinYearIndex`, `lastThinDay`,
    `cropLoadPct: Math.round(cropLoadPct)` through `applyBlockWork`
    (L596–609, `applyBlockWork` L611–645).
- **Overload penalty (no bypass):** `perennialBlockFactor` computes
  `load = block.cropLoadPct ?? profile.targetCropLoadPct` and, when
  `load > targetCropLoadPct` (75), multiplies by
  `1 − min(0.25, (load − 75) × 0.005)` (L1484–1489). A caller setting 100 gets
  the maximum penalty; setting below target earns no bonus. The default is
  75 (target), so a skipped thin call incurs no penalty — reported as F-04.
- **Ledger:** `applyBlockWork` debits `labor` and credits `cash` once (L611–645).
- **Persisted state / invariants:** `cropLoadPct` bounded 0..100 in
  `invariants-extra.ts` L590–592.
- **Observation:** `perennialBlockView` reports `cropLoadPct`,
  `targetCropLoadPct`, `trainingSystem`, `trainingSystemYieldFactor` (L1710);
  `get_perennial_status` reports `trainingSystemYieldFactor`/`CostFactor`
  (registry L699–700).

## Evidence matrix

| Claim | Source | Evidence |
|---|---|---|
| Four training systems and four factor pairs | `perennial-blocks.ts` L233–252 | source-verified |
| Cost factor applied at establishment | L278–292 | source-verified |
| Yield factor applied at harvest | L1006–1015 | source-verified |
| `thinFruit` finite 0–100 validation | L579–581 | source-verified |
| Thin window 90–150 for strawberry | profile L187–188; `inWindow` L582–584 | source-verified |
| Once per year guard (`lastThinYearIndex`) | L585–587, L601 | source-verified |
| Cost charged `acres × 18,000¢` via ledger once | L588–594; `applyBlockWork` L611–645 | source-verified |
| Overload penalty cannot be bypassed | L1484–1489 | source-verified |
| Crop load bounded in invariants | `invariants-extra.ts` L590–592 | source-verified |

## Gate checklist

- Exposed: PASS.
- Reachable: PASS in code (outside window returns `PRECONDITION_FAILED` with window disclosure).
- Executed: PASS — persisted crop load, single ledger post.
- Effective: PASS — overload lowers quality factor.
- Observable: PASS — status/view show crop load and target.
- Failure modes: `precondition`/validation refusals are specific and non-destructive.

## Outcome

**Functional** for the training/crop-load mechanic. Finding F-04 (skipping
thinning is consequence-free because the block defaults to the target load).
Evidence class: `source-verified`. Runtime: not re-probed.

