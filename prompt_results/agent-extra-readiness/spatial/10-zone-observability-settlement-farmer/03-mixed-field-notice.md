# Stage 3 — Mixed-field notice

`src/farmbench/engine/zone-fanout.ts#mixedFieldNotice:101-115` headlines skipped zones (`skipped Z-01(ZONE_NOT_MATURE); …`) with code `MIXED_FIELD_USE_ZONE_TOOL`; `headlineSkips:118-124` sorts so failures come first. `[SOURCE]`

## `--seed 1` probe [RUNTIME]

The notice was produced correctly: `"skipped Z-01(ZONE_NOT_MATURE); harvest fanned out per zone on heterogeneous field F-001"`. However `run.state.notices` contained zero entries with that code — the notice lives in the tool result only.

## Live callers

`tools/registry-work-order-planting.ts:1581` and `tools/registry-work-order-harvest.ts:664` attach it to `data.notices`; no `state.notices` writer exists for this code (`engine/zone-observability.ts:25` only maps the label). `[SOURCE]`

## Verdict

MEDIUM finding F1 — "never silent" holds for the immediate tool response but not for later briefings or `get_zone_alerts`. Fix: persist the notice into `state.notices` with day/year/phase, deduped by work-order id + verb.
