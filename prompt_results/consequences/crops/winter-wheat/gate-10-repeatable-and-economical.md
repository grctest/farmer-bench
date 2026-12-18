# Gate 10 — Repeatable and economical

**Verdict: Partial.** A second cross-year season is possible after a zoned harvest, but not after a stuck whole-field stand; one guard path throws instead of failing safely; and the default 365-day season cannot complete even one winter-wheat cycle.

## Trace tuple

| Item | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `terminate_crop`, `end_day`, `run`/`season --days`. |
| Registration and availability predicate | Gate 1 entries; `--days` bounded 1..3650 (`season/cli.ts:726-727`, `cli/commands/run.ts:238`). |
| Handler | Planting/harvest/terminate handlers; replant path `crop-zone-commit.ts:868-873`. |
| Engine mutation | Stand cleared after harvest (whole-field `crop-completion-harvest.ts:452-471`; zones `crop-zones.ts:1476-1485`), history row appended. |
| Scheduler/Night caller | Completion loop `scheduler/index.ts:2657-2706`. |
| Persisted state | Field/zone freed; history rows; ledger. |
| Observation/alert | Field status stage/zone status; no second-season warning. |
| Recovery action | Harvest (zoned) or terminate a failed stand. |
| Buyer/disposal gate | Same sale paths each season. |
| Ledger/NAV settlement | Each season settles its own lots; NAV carries the remainder. |
| Exact source symbols | `harvestZone`, `applyHarvestFieldChanges`, `applyZoneDECommit`, `replantZone`, `canReplantZone`, `runScheduler`, `failCropSettlement`. |
| Evidence class | source-verified. |

## Repeatability

- **Second cross-year season after a zoned harvest: yes.** `harvestZone` clears the zone stand and appends a history row with yield, so the zone is `fallow` and plantable again. The lot id includes `Y{yearIndex}`, so a year-2 harvest cannot collide with a year-1 lot.
- **Second season after a whole-field harvest: yes.** `applyHarvestFieldChanges` removes the stand and writes history.
- **Second season after a missed whole-field window: no.** The stand is mature, unharvestable and non-terminable (finding F3); that field is dead for the rest of the run.
- **Second season after a failed autumn stand: partial.** Whole-field: terminate + replant works. Zoned: `plant_field replant:true` calls `replantZone`; in autumn `canReplantZone(1650, day 178–219, frost 290, 12 GDD/day)` sees only 852–1,344 remaining GDD and throws `NO_REPLANT_WINDOW` from inside the Night completion.

## Guard-path safety

| Guard | Behaviour | Safe? |
|---|---|---|
| Harvest outside year-offset window (whole-field) | Coded `OUTSIDE_HARVEST_WINDOW` with data and enabling tool | Yes |
| Harvest a failed stand | Coded `CROP_FAILED` with reason | Yes |
| Terminate a healthy non-cover | Coded `NOT_A_COVER` with reason | Yes |
| Harvest with no bin capacity | Order queued `BIN_FULL`, stand intact, notice names `sell_grain`/`build_structure` | Yes |
| Replant a zone in autumn | `TypeError` raised in `applyZoneDECommit`, no catch in the completion loop | **No** |
| Sale of a severe-moisture lot | Coded refusal with `manage_storage`/`dry_batch` | Yes |

## Economy

- The crop is a two-year capital commitment: year-0 costs (seed, N, field work) against year-1 revenue. In a 365-day season the revenue is unreachable by construction, so the default benchmark horizon makes it a pure drain on the planted acres except for growing-crop NAV.
- On a 730-day run the catalog economics are positive at full yield before machinery/labour (`48,000 ¢/ac` grain gross, `4,800 ¢` seed, `4,950 ¢` N, 20% harvest-cost share in the stand's valuation, plus ~`19,980 ¢/ac` straw inventory at 12 ¢/kg), but realized yield, price and quality are not verified here.
- Support cost is separate from viability: the 730-day horizon is supported by the CLI/runtime, disclosed at booking and in field status, and does not change rules or scoring.

## Verdict

Repeatable after a completed harvest, not after the stuck case; one reachable guard throws rather than returning a coded refusal; economically incomplete on the default horizon.
