# Stage 6: Mail and documents — records-logbook-farmer

## Stage verdict

Partially functional (arrival/triage real; two required actions not dispatched — source-verified)

## Scope

`manage_mail action=receive|list|open|flag|route`, `close_program_documents` and program status tools: arrival/expiry, required-action matching, dispatched engine effects, document closure and rejection recovery.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `manage_mail` (`observe`, M/A/E), `close_program_documents` (`programs`), program status reads — single entries | source-verified |
| Provider schema / fallback / aliases | Handlers read `letterId`, `toolName`, `programId`; aliases mirrored at dispatch | source-verified |
| Dispatcher validation | Dispatcher phase/schema validation; `PREREQUISITE` before opening/routing, `DISPATCH_FAILED` on a bad route | source-verified |
| Handler | `letters.ts#routeLetter` with `letters.ts#letterDispatcher`, `receiveLetters`, `openLetter`, `flagLetter` | source-verified |
| Engine mutation | `letterDispatcher` dispatches only `test_forage` and `consult_union_rep`; other required actions return state unchanged | source-verified |
| Scheduler / Night caller | `advanceLettersNight`/arrival streams resolve mail on seeded postal days | source-verified |
| Persisted state / invariants | Letters bounded with `requiredAction`/`reliability`; `assertLettersState` validates triage | source-verified |
| Observation / alert | `lettersAlerts` surfaces arrived/flagged letters and enabling tools in `buildObservation` | source-verified |
| Ledger / NAV / scoring | Dispatched forage tests/consultations post their own costs; undelivered routes leave cash unchanged | source-verified |

## Positive path

Receiving and opening a lab letter then routing `test_forage` invokes the real forage test and records the result on the lot; closing program documents sets closure markers.

## Negative / guard path

Routing an unopened letter returns `PREREQUISITE`; routing `file_log_entry` or `schedule_delivery` only records intent (M-38-3); a failed dispatch leaves the letter state intact.

## Exact source citations

- src/farmbench/tools/registry/letters.ts#lettersToolEntries#letterDispatcher
- src/farmbench/engine/letters.ts#LETTER_TEMPLATES#routeLetter#letterDispatchRequest
- src/farmbench/tools/registry/programs.ts#programsToolEntries

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


- **M-38-3 (Medium)** — Two letter required actions have no dispatched effect.
