# Prompt: The sunlight-day-length farmer

Audit of FarmBench through one narrow lens: **solar radiation and day length as the pacemakers of the season** — day length, GDD, photoperiod and vernalization deciding whether light and thermal time actually pace crop development, end to end over a full 365-day season, through the public tool surface.

Re-derived from the current tree on 2026-12-28 against `prompts/environmental-prompts/10-sunlight-day-length-farmer.md`.

## Verdict

**Ready for a light-paced profitable year.** Every finding in [findings-and-fixes.md](findings-and-fixes.md) has been implemented at the root cause: the day-length and solar envelopes are phased to the crop-year calendar, solar GDD scaling reaches whole-field, day-neutral and zoned stands, zoned photoperiod can accelerate long-day stands, spring barley carries the catalog `photoperiod_response: long_day` flag so a light-sensitive crop matures and harvests inside the 365-day year, winter-wheat seed is priced and affordable in lb/ac, and the orientation tools publish one consistent daylight/solar/thermal readout. The original audit evidence below is retained as the pre-fix baseline; the implementation status table in [findings-and-fixes.md](findings-and-fixes.md) records exact files and targeted test evidence.

- Evidence classes: `runtime-probed` (fixed-seed dispatcher session, seed `1`) and `source-verified` (code, catalog, docs).
- Runtime probe: seed `1`, winter wheat planted into zone `Z-01` of `F-001` on day 188 (Sep 4), traced daily until the farm went bankrupt on day 223 (Oct 9).

## Headline numbers

| Check | Result | Class |
|---|---|---|
| Day-1 field status exposes day length / latitude / solar | only `get_observation` does; `get_field_status` and `get_climate` do not | runtime-probed |
| Day length on run day 1 (Mar 1) | `dayLengthHours = 8.996` h (phenology) vs `capacity.daylightHours = 10.995` h (calendar) | runtime-probed |
| Solar peak | day 185 (Sep 1) = 20.9 MJ/m²/day; Dec 21 = 15.8 MJ/m²/day | source-verified |
| Winter wheat GDD available, day 185→365 | ≈ 1,404 at most (full vernalization) — below the 1,568 mature threshold | source-verified |
| Winter wheat planted day 188 (Sep 4) in `Z-01` | `emergence` 58.42 GDD / 126 chill hours at day 223, then farm bankrupt (insolvent); never `mature` | runtime-probed |
| Harvest attempt | `harvest_field` → `BANKRUPT` at day 223; a mature zoned stand is refused `OUTSIDE_HARVEST_WINDOW` (`year_offset: 1`, "unreachable in a 365-day run") | runtime-probed |
| Solar GDD modifier applied to day-neutral / zoned stands | no (long-day whole-field only) | source-verified |
| Photoperiod can accelerate a zoned stand | no (`allowCeiling` omitted → clamped to 1.0) | source-verified |

## Report contents

- [01-orientation.md](01-orientation.md) — `get_field_status`, `get_climate`, observation light/GDD readouts
- [02-planting-thermal-time.md](02-planting-thermal-time.md) — planting work order → stand → sowing-date GDD
- [03-gdd-accumulation.md](03-gdd-accumulation.md) — daily heat units, base/upper cutoff, solar modifier
- [04-vernalization.md](04-vernalization.md) — chilling accrual and the flowering/stem-extension gate
- [05-photoperiod.md](05-photoperiod.md) — day length and stage pacing for sensitive crops
- [06-development-pacing.md](06-development-pacing.md) — stage transitions and their yield / harvest consequences
- [07-profit.md](07-profit.md) — does light synchronisation pay in a fixed-seed 365-day year?
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol-level fixes
- [verification.md](verification.md) — anchors, evidence classes and probe log

## Method

- Docs read: the non-test `lat.md` documents relevant to the lens (`crops.md`, `weather.md`, `season-workflows.md`, `tool-domains.md`, `tool-catalog.md`) plus root `README.md`.
- Runtime: `createRun({ seed: '1' })` + `createSession`; all reads and mutations through `invokeTool` (`get_field_status`, `get_observation`, `get_climate`, `get_crop_guide`, `borrow_operating_line`, `order_input`, `configure_machine`, `unlay_machine`, `plant_field`, `harvest_field`). Day advancement used the engine's own `endPhase` with the session's system set for wall-clock speed; every state read/write in the loop is the dispatcher path.
- No live model provider was called. No file outside `prompt_results/agent-environmental-readiness-v2/sunlight-day-length-farmer/` was modified.
