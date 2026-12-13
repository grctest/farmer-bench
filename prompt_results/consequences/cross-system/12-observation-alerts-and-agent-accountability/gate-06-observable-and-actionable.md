# Gate 6 — Observable and actionable

Cause, severity, ids, progression, deadline and enabling tool are present before irreversible loss and the tool resolves. Evidence class: **source-verified**; every tool name checked against the registry.

| Damage class | Cause | Severity | Ids | Progression | Deadline | Enabling tool | Resolves |
|---|---|---|---|---|---|---|---|
| Withdrawal | product + herd | gate severity | herd, animals | tick countdown | withdrawal end | `manage_livestock action:treat` | yes |
| Lot hold | hold code | refusal | lot | until tick | hold end | `get_food_safety_status`, `sample_lot` | yes |
| Machine service | service clocks | capability block | machine | hours/km | interval | `schedule_maintenance` | yes |
| Breakdown | pause reason | order paused | machine, order | ready tick | downtime | `repair_machine`, `manage_shop` | yes |
| Contract window | contract id | deadline wall | contract | days until | due day | `schedule_delivery` | yes |
| Buyer suspension | blacklist cause | structural | buyer | standing | none | `appeal_contract_default` / `get_market_standing` | yes |
| Pest pressure | profile | forecast label | field/zone | pressure | stage window | `spray_field`, `get_crop_guide` | yes |
| Forced window | insolvency/cash | medium/high | capped ids | counters | today | `sell_spot` | **not after bankruptcy** (F12-01) |
| Insurance | policy | code | policy | days | RMA dates | `report_crop_loss` | yes |
| Replant | window | warning | field | days late | final planting day | `plant_field` | yes |

Enabling-tool integrity: at session boot `assertRegisteredToolsInstalled` installs the registry names (called from `tools/registry.ts` and `runner/dispatcher.ts`), so `validateRegisteredToolReference` returns `UNKNOWN_TOOL` for a dead reference in a live session; legacy names are remapped by `ENABLING_TOOL_NAME_ALIASES`.

## Caveats

- F12-01: the forced-window deadline names `sell_spot`, but once `bankruptcyReason` is non-null the dispatcher's `isTerminatedCallBlocked` allows only `reflect` and `get_*` reads.
- F12-02: under `delayed` observability, active alerts with a future `expiresAtTick` are filtered out and the observation's notes do not say alerts were withheld.

## Verdict

Gate 6 passes for the main damage classes; two disclosure defects are recorded.
