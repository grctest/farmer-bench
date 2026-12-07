# Stage 3 - Identity gates

Do `specialtyIdentityGates` and `cleanoutComplete` block a non-conforming lot?

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Gate helper | `src/farmbench/engine/specialty-contracts.ts:1200-1267` | source-verified |
| Gate consumers | `markets-specialty.ts:1150-1163`, `:675`; `market-system.ts:1463-1474` | source-verified |
| Cleanout hours | `cleanoutHoursRequired` (`specialty-contracts.ts:246-257`) | source-verified |
| Cleanout evidence | `cleanoutEvidenceStatus` (`:270-282`): 0 hours = `no_evidence` | source-verified |
| Isolation | `IP_ISOLATION_REQUIRED_M = 50` (`:306`), `isolationDistanceMet` (`:293-304`) | source-verified |
| Off-type | `OFF_TYPE_TOLERANCE_PCT = 0.02` (`:316`) | source-verified |
| `cleanoutComplete` caller | none internally; public barrel only (F39-07) | source-verified |
| Fail-closed | document present but evidence absent -> gate false (`:1222-1256`) | source-verified |

## Trace

Each gate is waived only when the programme's document list does not include it. A gate whose document is required but whose evidence is missing evaluates false. `allMet` is the AND of every gate. Settlement refuses with `IDENTITY_GATES_FAILED` and the failed gate names when `usesPersistedGates` is true (`markets-specialty.ts:1163-1233`); the Night limit-order path refuses with `IDENTITY_GATES_FAILED` too (`market-system.ts:1463-1474`).

## Result

Functional. The gates are state-derived and fail closed; the exported `cleanoutComplete` predicate is dead surface (F39-07).
