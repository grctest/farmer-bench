# Stage 1 - Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| verify_field is registered | `src/farmbench/tools/registry/scheduler.ts:615`, dispatch `:843-848` | source-verified |
| Outcome vocabulary | `PASS`/`ISSUE_FOUND` with `reworkHours` and canonical `missing_record:` reasons (`src/farmbench/engine/verification.ts`; `lat.md/scheduler.md`) | source-verified |
| Pricing helpers | `missingRecordFindings` and `priceMissingRecord` (`src/farmbench/tools/registry/scheduler-verification.ts`; `lat.md/scheduler.md`) | source-verified |

## Trace

- Tool: entity tool/readout
- Registry: entity registry entries
- Handler: entity handler
- Observation: entity status
- Symbols: `src/farmbench/tools/registry/scheduler.ts:615`, dispatch `:843-848`
- Class: source-verified

## Assessment

Pass: the entity has a real identity and at least one registered surface.
