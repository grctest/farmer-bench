# Stage 4 - Protection

Stage question: does a clamp or heated store change the persisted condition and measurably avoid the loss?

## What works

- A clamp labelled `protected` is skipped by the frost step (`src/farmbench/engine/crop-quality.ts:498`), so the label measurably avoids the frost write.
- Protection is reachable through three tools:
  - `store_root_crop` accepts `clampCondition` or `frostProtection: true` and **defaults to `protected`** when omitted (`src/farmbench/tools/registry/storage.ts:2841-2848`).
  - `manage_storage` action `protect_clamp` charges `PROTECT_CLAMP_COST_CENTS` = 1,200 cents, raises storability by at most 0.1 (cap 0.95) and sets `protected`; an already-protected lot is refused with `PRECONDITION_FAILED` and no second charge (`src/farmbench/tools/registry/storage.ts:273-361`, `2386`; `src/farmbench/engine/crop-quality.ts:2504-2529`).
  - `configure_root_store` writes temperature, RH and ventilation only (`src/farmbench/tools/registry/storage.ts:3201-3338`).
- Beyond frost, cellar condition is priced in the same Night sweep: warm/cold/dry deviation, bruise and rot share scale the monthly loss (`src/farmbench/engine/crop-quality.ts:1146-1181`), the clamp regime multiplies it (`protected 1 / warm 1.8 / wet 2.4 / frozen 3`, `266-273`, `1443-1446`), and structure condition (`src/farmbench/engine/storage-logistics.ts:219-222`) plus ventilation (`src/farmbench/engine/crop-quality.ts:1458`) multiply it further.

## What is broken or missing for an AI agent

- **Protection is a persisted label, not a physical state** (RC-4). A lot marked `protected` skips frost loss regardless of its recorded cellar temperature, including -30 C (`src/farmbench/engine/crop-quality.ts:498`; `configure_root_store` accepts down to -30 C, `src/farmbench/tools/registry/storage.ts:3257-3260`). Conversely `clampCondition: 'frozen'` is only ever set by the caller - no sub-zero night transitions a clamp to `frozen` - so the 3x multiplier is caller-label-driven (`src/farmbench/engine/crop-quality.ts:266-273`, `1443-1446`), and a lot can be simultaneously "protected" from frost and decaying at 3x from cold. At store time protection costs nothing by default (`src/farmbench/tools/registry/storage.ts:2841-2848`), so the paid `protect_clamp` is only relevant to lots stored without it.
- **A heated store is not modelled** (RC-5). Cellar temperature and humidity are free caller claims: `configure_root_store` writes any reading in -30..50 C / 0..100% RH with no heating/cooling cost, equipment or weather coupling (`src/farmbench/tools/registry/storage.ts:3257-3260`), and `store_root_crop` accepts -5..40 C (`2822-2835`). The Night decay multiplier trusts those readings (`src/farmbench/engine/crop-quality.ts:1435-1441`), so recording the ideal 7 C / 92% band removes the warm/dry penalties for free, while the frost step ignores them entirely. There is no utility charge for keeping a root cellar above freezing.
- **`clampHoldDays` is dead persisted state** (RC-3). `store_root_crop` validates and writes a 10-30 day hold (`src/farmbench/tools/registry/storage.ts:2918-2938`, persisted at `3043`, `3072`), and the observation displays it (`src/farmbench/engine/observe.ts:449-451`), but no decay, settlement or alert reads it; `CLAMP_HOLD_EXCEEDED` fires on `clampDays > 30` regardless of the configured hold (`src/farmbench/engine/observe.ts:458-471`). A 10-day hold has no consequence beyond the generic decay.
- **The frost notice points at the wrong tool** (RC-2). `ROOT_FROST_EXPOSURE` maps to `configure_root_store` in `NOTICE_TOOL_BY_CODE` (`src/farmbench/engine/observe-alerts.ts:3838`), which cannot set `clampCondition`; the mapping is surfaced to agents by `noticeEnablingTool` (`src/farmbench/engine/observe-views.ts:4528`). Following the notice therefore does not stop the loss. The same fallback maps `root:`/`clamp`-prefixed alert ids to `configure_root_store` (`src/farmbench/engine/observe-alerts.ts:4016-4018`).

## Verdict

Protection avoids the frost write and cellar condition is priced, but protection is an assertion rather than a physical store, the readings that drive decay are free claims, and the alert points at a tool that cannot protect.
