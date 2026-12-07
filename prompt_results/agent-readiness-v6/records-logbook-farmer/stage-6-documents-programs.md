# Stage 6 — Documents and programs

`close_program_documents` and program status tools: required-document closure, deadlines,
persisted filing evidence, rejection recovery.

## Tools / symbols

- `src/farmbench/tools/registry/programs.ts#programsToolEntries`
- `src/farmbench/engine/observe.ts#buildObservation`
- `src/farmbench/engine/compliance.ts#sweepMmpDeadlines` (632-...)

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | programs tools registered | source-verified |
| Reachable | requires an enrolled program | source-verified |
| Executed | closure validates required documents | source-verified |
| Effective | filing evidence persisted to program state | source-verified |
| Observable | program status + observation alerts | source-verified |
| Settled/durable | markers persist across ticks | source-verified |
| Repeatable | rejection returns a typed code, retry allowed | source-verified |

## Trace

- **Document closure:** `close_program_documents` checks the program's required-document
  set against persisted evidence before marking closed.
- **Deadlines:** MMP deadline sweep shares the compliance once-only marker pattern.
- **Rejection recovery:** a rejected closure leaves state unchanged and returns a code so
  the agent can supply missing documents and retry.

## Assessment

**Functional (source).** Program document closure reads persisted evidence and is
recoverable on rejection.
