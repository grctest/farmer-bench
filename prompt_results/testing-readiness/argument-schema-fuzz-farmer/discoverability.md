# Discoverability

Checks that unknown-entity rejections name an enabling tool instead of a bare generic code.

## Documented intent
- `lat.md/tool-domains.md`, `lat.md/error-model.md`: rejections should identify the tool that creates the missing entity.

## Current source / runtime
- `[runtime-probed]` `get_soil_report{fieldId:'NOPE'}` → `VALIDATION_ERROR` with reason "field does not exist", no enabling tool. `[source-verified]` (`tools/registry/markets/soil handler`).
- `[runtime-probed]` `manage_livestock{herdId:'NOPE'}` → `UNKNOWN_ID` (also untidy code per FS-4), no enabling tool. `[source-verified]`.
- `observe.ts#noticeEnablingTool` exists as a shared enabling-tool map but is not applied to these rejections. `[source-verified]`.

## Finding
- **FS-6 (still open, Medium):** unknown-entity codes are not mapped to `NOT_FOUND` and lack `enablingTool` hints. `[runtime-probed]`, `[source-verified]`

## Verdict
Generic rejection: **pass**. Actionable hint: **gap**.
