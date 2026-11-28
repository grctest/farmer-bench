# Stage 3: instruction quality

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Instruction text is graded | `spray_field` with `instructionText` | `scoreSprayTicketInstruction` defined | score used only inside multiplier | n/a | no dedicated persisted grade | n/a | advisory only | spray-ticket-terms.ts:125 | source-verified |
| Completeness drives the priced drift factor | `spray_field` ticket fields | `sprayTicketCompleteness` -> `sprayTicketDriftMultiplier` | consumed at settlement | n/a | effect data | n/a | 0.5/0.75 factors | spray-ticket-terms.ts:154,337; crop-operations.ts | source-verified |
| Wording has no external consumer | n/a (engine helper) | no caller outside its module | n/a | n/a | n/a | n/a | n/a | spray-ticket-terms.ts#scoreSprayTicketInstruction | source-verified |

## Complete source trace

`scoreSprayTicketInstruction` grades wording but is called only inside `sprayTicketDriftMultiplier`, which also reads `sprayTicketCompleteness`; the priced settlement factors are driven by field completeness (`mapRef`, `bufferM`, `stopRule`, `readBack`), not by wording quality (T-03). No dedicated persisted instruction grade reaches NAV. The prompt's distinction between completeness and wording is resolved in source: completeness is the settlement authority, wording is advisory.

## Stage findings

- T-03: wording graded but advisory; document or wire with a published weight.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
