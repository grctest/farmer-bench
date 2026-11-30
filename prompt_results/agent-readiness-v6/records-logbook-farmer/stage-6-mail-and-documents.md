# Stage 6 — Mail and documents (records farmer)

Stage verdict: **Fully functional by source.** Evidence: **source-verified**.

## Scope
`manage_mail action=receive|list|open|flag|route`, `close_program_documents`, program status tools: arrival/expiry, required-action matching, dispatched engine effects, document closure, rejection recovery.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `lettersToolEntries:75`; `close_program_documents` at `programs.ts:1019`. | source-verified |
| Reachable | Letters route through a dispatcher-aware tool (`letters.ts:30`). | source-verified |
| Executed | `routeLetter:371` invoked at `letters.ts:183`; effects land in engine state. | source-verified |
| Effective | Routed letters invoke real engine effects, not just a status flag. | source-verified |
| Observable/recoverable | `get_observation` surfaces pending letters/documents and enabling tools (`observe.ts:2702`). | source-verified |
| Settled/durable | Closure markers persist; `assertStateInvariants:115`. | source-verified |
| Repeatable/economical | Duplicate route/open handled by engine state; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `manage_mail` (receive/list/open/flag/route), `close_program_documents`, program status reads.
- **Registration/availability:** `letters.ts#lettersToolEntries:75`; `programs.ts:1019`; `TOOL_REGISTRY:579`.
- **Handler:** `registry/letters.ts` dispatch at `:183`; `programs.ts` closure handler.
- **Engine mutation:** `engine/letters.ts#routeLetter:371` applies routed effects; program documents closed in state.
- **Scheduler/Night caller:** letter arrival/expiry driven by season/letter system; no dead helper relied on.
- **Persisted state/invariants:** letters/program documents; `assertStateInvariants:115`.
- **Observation/alert:** `buildObservation:2702`.
- **Ledger/NAV:** no direct posting; effects may unlock program/credit paths.
- **Exact symbols:** `src/farmbench/tools/registry/letters.ts:30,75,183`; `src/farmbench/engine/letters.ts:371`; `src/farmbench/tools/registry/programs.ts:1019`.

## Positive path
Receive, open and route a letter; assert the engine effect lands and the required action clears.

## Negative / guard path
Route an unknown letter id; assert a specific rejection with no state mutation.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/operations-log.ts#recordCompletedWorkOrder`, `src/farmbench/engine/operations-log.ts#withAutoRecordedWorkOrders`, `src/farmbench/engine/commands.ts#executeCommand`. Historical stage analysis above is retained; no runtime probe was run.
