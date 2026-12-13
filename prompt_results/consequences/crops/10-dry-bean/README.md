# Consequence audit - dry bean

Target: `prompt_results/consequences/crops/10-dry-bean/` (overnight re-run batch).
Source prompt: `prompts/consequences/crops/10-dry-bean.md`.

## Scope

What happens after a `dry_bean` stand is planted outside its window, unharvested
through pod shatter, harvested too wet, over-dried or held in a hot bin, or
rejected for splits, foreign material or Sclerotinia/mycotoxin suspicion.
Sunflower is the Sclerotinia predecessor coupling path; elevator, co-op and food
hub are the outlets; the bin/dryer is the storage path.

## Run identity

| Item | Value |
|---|---|
| Seed | `1` (repeat `2`, `3`; nothing run) |
| Ruleset | `standard` |
| Opening scenario | `buildStartingState` - one 40-acre leased field `F-001`, no stand |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days (730 for rotation/year-boundary) |
| Weather seams | `realism_v1` for zone/weather seams |

## Evidence classes

- **source-verified** - read in current source.
- **committed-artifact** - catalog JSON / lat.md.
- **runtime-probed** - none. Runtime behaviour was **not re-probed**: no
  simulator, dispatcher, tests, lint/typecheck/`lat check`, full chain or provider.
- **historical** - prior `prompt_results/consequences/crops/dry-bean/` report.

## Overall verdict

**Not functional for the storage/drying half; partially functional overall.**

The agronomic half is live: the May 15-Jun 20 window, frost kill at 2 C
hardiness, Sclerotinia pressure shared with sunflower, the Oct 20 pod-shatter
deadline with an alert, dry-bean moisture/split/FM docks, the 22% severe
moisture grade cap, the 35 C drying-air ceiling with heat-damage accounting, and
the excess-N drydown overlay.

The storage/drying half is not functional in practice: a harvested dry bean is
a **pound** lot, and `store_grain`, `dry_batch`, `haul_load` and the Night grain
shrink only accept bushel lots or pound *oilseed* lots. Dry bean is handling
class `grain`, so none of them accept it. The `storage_sensitive` flag, the hot-bin
shrink, the silo-heating gate and the dryer heat-damage path cannot be reached
from a real dry-bean lot. Pod-shatter also ignores field acres and is missing
from zoned settlement.

## Separate results

- **Technical support: Partially functional.** Harvest, grading, sale and
  Sclerotinia are wired; storage/drying are not reachable for the lot unit.
- **Economic result: Partially functional.** Docks and shatter price at sale,
  but the storage/drying losses the prompt targets cannot be realized.

## Coverage caveats

- No runtime probe; magnitudes are source-derived.
- Prior dry-bean report is historical and reconciled in `findings-and-fixes.md`.
