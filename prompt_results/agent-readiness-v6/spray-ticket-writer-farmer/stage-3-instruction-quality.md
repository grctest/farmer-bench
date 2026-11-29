# Stage 3: instruction quality (spray-ticket writer, v6 re-run)

**Verdict:** Partially functional. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Symbol | Current source | Consumer | Evidence |
|---|---|---|---|---|
| Exposed | `scoreSprayTicketInstruction` | `engine/spray-ticket-terms.ts:125` | only caller `sprayTicketDriftMultiplier` at `:158` | source-verified |
| Effective | `sprayTicketCompleteness` | `spray-ticket-terms.ts:65`, called at `:154` and `:337` | drift multiplier and settlement | source-verified |
| Executed | `sprayTicketDriftMultiplier` | `spray-ticket-terms.ts:148` | `crop-operations.ts:856` prices worked pass | source-verified |
| Recoverable | caller wording claim | handler echoes unsupported keys via `ignoredArgs` | non-destructive | source-verified |

## Trace

`scoreSprayTicketInstruction` grades `instructionText`/`instruction` wording but has **no caller outside its defining module**; its only invocation is internal to `sprayTicketDriftMultiplier` (`:158`). The priced drift factors come from `sprayTicketCompleteness` (`:154`), which `crop-operations.ts:856` and `priceSprayStopBreach` (`:337`) consume. Hence completeness changes money while wording is advisory: a stored grade with no independent live consumer is not an implemented wording loop. This is T-03 (Medium); the engine behaviour is internally consistent but differs from a "wording quality" reading of the prompt.

Finding link: [T-03](../findings-and-fixes.md#t-03--instruction-wording-is-graded-but-is-not-the-settlement-authority).
