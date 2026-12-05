# Stage 6 - Mail and documents

## Scope

`manage_mail action=receive|list|open|flag|route`, `close_program_documents` and
program status tools: arrival/expiry, required-action matching, dispatched engine
effects, document closure and rejection recovery.

## Trace

- `manage_mail` is one `observe` entry, phase `M/A/E`, with a closed hand-written
  schema (`action|verb`, `letterId`, `toolName`, `count`, `flagged`)
  (`tools/registry/letters.ts:37-181`). `receive` generates a seeded seasonal batch,
  `list` reports arrival/due/expiry/freshness, `open` reveals the template,
  required action and prerequisite chain, `flag` marks priority, and `route` calls
  `routeLetter` with `letterActionDispatcher` (`engine/letters.ts:371-427`).
- `letterActionDispatcher` (`engine/commands.ts:124-175`) performs real effects:
  `test_forage` -> `testForageLot`; `consult_union_rep` -> `requestConsultation`;
  `file_log_entry` -> `fileOperationsLog({action:'letter_filed'})`; and
  `schedule_delivery` -> appends a `delivery` scheduled item. An unhandled action
  returns the unchanged state, and `routeLetter` converts that into
  `DISPATCH_FAILED`/`UNSUPPORTED_LETTER_ACTION` (`letters.ts:398-404`).
- Arrival/expiry truth is `letterFresh`/`letterExpiry`; alerts are
  `lettersAlerts` (`letters.ts:440-463`).
- `close_program_documents` is one `finance` entry, `M/A/E`
  (`tools/registry/programs.ts:1265-...`). It resolves a known program's required
  documents (or an explicit list), refuses unbacked crop proof-of-loss documents
  (`NO_LOSS_RECORD`), returns `MISSING_DOCUMENT` with the exact missing set, and
  records a closure marker only when the transitive closure is complete.

## Evidence matrix

| Tool/schema | Registration/availability | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence class | Gate verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `manage_mail` | one observe entry, `M/A/E`, closed schema | letters handler | letters list, flags, routing, dispatched effects | none | `letters[]`, scheduled delivery, log row | `lettersAlerts` in observation | none directly | `src/farmbench/tools/registry/letters.ts#lettersToolEntries`; `src/farmbench/engine/letters.ts#routeLetter` | source-verified | Exposed pass; Executed pass |
| `close_program_documents` | one finance entry, `M/A/E` | programs handler | records closure marker | none | `programsState.applications[]` | status tools | none | `src/farmbench/tools/registry/programs.ts#programsToolEntries` | source-verified | Exposed pass; Effective pass |

## Gate assessment

- **Exposed/Reachable/Executed:** pass - mail routes to real engine effects; the
  union-notice dispatch is keyed by letter id so it dedupes with `consult_union_rep`.
- **Effective:** pass - closure is evidence-checked (required documents, references,
  crop-proof backing) rather than caller-asserted.
- **Observable and recoverable:** pass - `open` reports the required action, args and
  prerequisite chain; `list` reports freshness and routing; failures carry specific
  codes (`NOT_FOUND`, `PREREQUISITE`, `DISPATCH_FAILED`, `MISSING_DOCUMENT`,
  `NO_LOSS_RECORD`).
- **Settled and durable:** pass - mailbox and document state are state-owned; the
  dispatched delivery is a scheduled item.
- **Repeatable and economical:** not established.
