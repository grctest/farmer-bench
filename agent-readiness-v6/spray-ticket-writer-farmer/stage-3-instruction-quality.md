# Stage 3 — Instruction quality — spray-ticket writer

## Stage verdict

Partially functional.

## Scope

Trace how `instructionText`/`instruction` is scored, persisted, audited and consumed by spray settlement; distinguish ticket completeness from wording quality and prove which changes drift odds, rework, efficacy or cost.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `spray_field` ticket keys admitted | Exposed | source-verified |
| Provider schema / fallback / aliases | `instruction`, `instructionText` keys via fallback sets | Admits keys | source-verified |
| Dispatcher validation | `validateToolArgs` | Enforced | source-verified |
| Handler | `extractSprayTicketFields` `registry-work-orders.ts:991` parses ticket | Real handler | source-verified |
| Engine mutation | `sprayTicketDriftMultiplier` `crop-operations.ts:753` live at settlement | Mutates odds | source-verified |
| Scheduler / Night caller | completion via `runScheduler` | Runs | source-verified |
| Persisted state / invariants | ticket fields on `effectData` | Guarded | source-verified |
| Observation | no ticket-grade readout | Missing | source-verified |
| Ledger / NAV / scoring | grade changes complaint odds only; no rework cost | Partial | source-verified |

## Positive path

`sprayTicketCompleteness` (`spray-ticket-terms.ts:65`) and `scoreSprayTicketInstruction` (`:125`) are called inside `sprayTicketDriftMultiplier` (`:148`), which is live at `crop-operations.ts:753-756`. A complete, well-worded ticket lowers the drift complaint multiplier and therefore persisted complaint odds.

## Negative / guard path

`applySprayTicketDriftTerm` (`:167`), `sprayTicketReworkHours` (`:201`) and `sprayTicketsForAudit` (`:331`) have no callers outside their file. A vague ticket changes odds but posts no rework hours/cost and is not passed into the inspection packet. A stored grade with no settlement consumer is exactly the advisory seam the prompt warns against.

## Exact citations

- `src/farmbench/engine/spray-ticket-terms.ts#sprayTicketCompleteness` (`:65`)
- `src/farmbench/engine/spray-ticket-terms.ts#scoreSprayTicketInstruction` (`:125`)
- `src/farmbench/engine/spray-ticket-terms.ts#sprayTicketDriftMultiplier` (`:148`)
- `src/farmbench/engine/spray-ticket-terms.ts#applySprayTicketDriftTerm` (`:167`)
- `src/farmbench/engine/spray-ticket-terms.ts#sprayTicketReworkHours` (`:201`)
- `src/farmbench/engine/crop-operations.ts` (`:753`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| S-01 | High | Three ticket helpers remain dead; instruction grade affects odds only, not rework cost or audit. |
