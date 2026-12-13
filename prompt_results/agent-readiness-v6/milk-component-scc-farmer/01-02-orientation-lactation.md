# Stages 1-2 - Orientation and lactation

Fixed setup: seed 42, ruleset `realism_v1`, scenario "standard diversified farm", horizon 365 days. Runtime not re-probed; claims **source-verified** unless labelled otherwise.

## Stage 1 - Orientation

`get_herd_status` is a read tool over herd state; `manage_dairy action=get_dairy_status` publishes lactation day, milkings per day, components, SCC, tank temperature/cooling state, dump share, withdrawals and next actions from persisted herd and tank seams (`src/farmbench/engine/dairy-operations.ts#bulkTankObservation`, `:515-528`). `get_observation` folds the same dairy alerts (`src/farmbench/engine/observe-alerts.ts` imports `shouldDryOff`, `tankDumpNotice`, `tankDumpShare` from dairy operations). Everything published is derived from state, not caller arguments.

| Anchor | Owner symbol | Evidence | Result |
| --- | --- | --- | --- |
| Herd status | `get_herd_status` | source-verified | Single registry read entry |
| Dairy status | `manage_dairy action=get_dairy_status` | source-verified | Lactation, SCC, tank, dump, withdrawal |
| Observation | `tankDumpNotice`/`shouldDryOff` | source-verified | Same engine view in alerts |

## Stage 2 - Lactation

Daily milk is `dailyMilkKg` over the Wood lactation curve (`woodLactationYieldLbPerDay` is a live caller at `dairy-operations.ts:164`), scaled by milking frequency and missed sessions. The 305-day window is the calibrated `CALIBRATED_DAIRY.lactationDays`, `dairyDryOffDue` drives automatic dry-off in `advanceHerdForTick` (`src/farmbench/engine/livestock-tick.ts:1039, 1078-1080`) and zero milk after it (`livestock-tick-helpers.ts:511`), and dry-off economics are published by `dryOffEconomics`. Milking requires a delivered parlor or a robotic-milker rule; parlor stalls, session caps, worker specialty/availability and daily shift caps are enforced at collect (`src/farmbench/tools/livestock/registry-livestock.ts:1254-1490`), with the tank serviceability gate at `:1491-1509`.

| Anchor | Owner symbol | Evidence | Result |
| --- | --- | --- | --- |
| Yield curve | `dailyMilkKg` + `woodLactationYieldLbPerDay` | source-verified | Calibrated curve, live |
| Dry-off | `shouldDryOff`/`dairyDryOffDue` | source-verified | Automatic and manual paths |
| Milking gate | parlor/robot + stalls + worker gates | source-verified | Real prerequisites, no hidden state |
| Tank gate | `bulkTankServiceable` | source-verified | Broken/undelivered tank fails closed |
