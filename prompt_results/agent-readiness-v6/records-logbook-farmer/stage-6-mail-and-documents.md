# Stage 6 — Mail and documents

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope
`manage_mail action=receive|list|open|flag|route`, `close_program_documents`, program status tools; arrival/expiry, required-action matching, dispatched engine effects, document closure, rejection recovery.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | mail/programs tools registered once. | source-verified |
| Reachable | requires received letters/program state. | source-verified |
| Executed | `routeLetter` applies engine effects. | source-verified |
| Effective | routing changes program/document state. | source-verified |
| Observable/recoverable | required actions/deadlines in observation. | source-verified |
| Settled/durable | documents persist and close. | source-verified |
| Repeatable/economical | duplicate routing guarded. | source-verified |

## Complete trace
- **Tool/action and schema:** `manage_mail` actions, `close_program_documents`, program status tools.
- **Handler:** `tools/registry/letters.ts#lettersToolEntries`; `tools/registry/programs.ts#programsToolEntries`.
- **Engine mutation:** `engine/letters.ts#routeLetter`.
- **Scheduler/Night caller:** letter arrival/dispatch Night passes.
- **Persisted state/invariants:** `assertStateInvariants` bounds letters.
- **Observation/alert:** `buildObservation` exposes required actions.
- **Ledger/NAV:** no direct cash for routing.
- Exact symbols: src/farmbench/tools/registry/letters.ts#lettersToolEntries; src/farmbench/engine/letters.ts#routeLetter; src/farmbench/tools/registry/programs.ts#programsToolEntries; src/farmbench/engine/observe.ts#buildObservation.

## Positive path
Receive and route a letter to its program; assert required action cleared.

## Negative / guard path
Route an unknown letter id; assert rejection with no state change.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
