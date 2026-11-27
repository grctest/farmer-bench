# Stage 6: Mail and documents — records-logbook farmer

## Stage verdict

Fully functional at the technical layer (source-verified; runtime not re-probed).

## Scope

`manage_mail action=receive|list|open|flag|route`, `close_program_documents`, program status tools; arrival/expiry, required-action matching, engine effects, closure and rejection recovery.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `tools/registry/letters.ts#lettersToolEntries`; `tools/registry/programs.ts#programsToolEntries` | source-verified |
| Provider schema / fallback | Mail actions/ids registered in fallback table | source-verified |
| Dispatcher validation | Letter id and route target must exist | source-verified |
| Handler | `engine/letters.ts#routeLetter` (routing reaches engine effects); program closure tool | source-verified |
| Engine mutation | Routing writes program/finance effects; closure marks documents | source-verified |
| Scheduler / Night caller | Night letter arrival/expiry pass creates and ages letters | source-verified |
| Persisted state / invariants | Letter ids unique; bounded notices | source-verified |
| Observation / alert | `buildObservation` publishes letter deadlines and enabling tools | source-verified |
| Ledger / NAV / scoring | Routed effect posts once; closure does not double-count | source-verified |

## Positive path

A received letter with a required action is routed to the engine effect, and the matching program document closes once.

## Negative / guard path

Unknown letter/target returns a specific rejection with pristine state; duplicate routing is a no-op.

## Exact source citations

- `src/farmbench/tools/registry/letters.ts#lettersToolEntries`
- `src/farmbench/engine/letters.ts#routeLetter`
- `src/farmbench/tools/registry/programs.ts#programsToolEntries`
- `src/farmbench/engine/observe.ts#buildObservation`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

No source-verified defect at this stage.
