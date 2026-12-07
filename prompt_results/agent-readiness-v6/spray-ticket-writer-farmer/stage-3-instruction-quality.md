# Stage 3 — Instruction quality

How `instructionText`/`instruction` is scored, persisted, audited and consumed by spray settlement; and whether a stored grade has a live consumer.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `instructionText` accepted by `spray_field`; scored by `scoreSprayTicketInstruction` (`spray-ticket-terms.ts:134`) |
| Reachable | Pass | always available |
| Executed | Partial | scored at creation only when `ticketPolicy=strict` (`registry-work-orders.ts:1921-1949`) |
| Effective | Partial | the score itself is advisory; the drift multiplier re-scores independently at completion (`crop-operations.ts:1163`) |
| Observable | Pass | `INCOMPLETE_TICKET` advice/missing |
| Settled | Pass | `strictTicketPolicy` persisted on the order (`registry-work-orders.ts:145-164`) |
| Repeatable | Pass | deterministic |

## Per-stage trace

- **Tool / schema:** `spray_field`.
- **Registration / availability:** `fieldWorkToolEntries`.
- **Handler:** `createSprayWorkOrder`.
- **Engine mutation:** order flag `strictTicketPolicy`; no grade stored on the effect.
- **Scheduler / Night caller:** none consuming the grade directly.
- **Persisted state / invariants:** `strictTicketPolicy` boolean.
- **Observation / alert:** strict-mode rejection data.
- **Ledger / NAV:** none from the grade; the completion-time `sprayTicketDriftMultiplier` prices drift.
- **Source symbols:** `[[src/farmbench/engine/spray-ticket-terms.ts#scoreSprayTicketInstruction]]`, `[[src/farmbench/engine/spray-ticket-terms.ts#sprayTicketDriftMultiplier]]`, `[[src/farmbench/engine/task-assignments.ts#scoreTaskInstruction]]`.
- **Evidence class:** source-verified.

## Key observations

- Wording quality and completeness are distinct: completeness counts the five precision fields (read-back counts only when `confirmed === true`, `spray-ticket-terms.ts:66-108`); wording reuses the chore-mirror `scoreTaskInstruction`.
- The stored `strictTicketPolicy` flag is not read by the drift pricing at completion; `sprayTicketDriftMultiplier` recomputes from the persisted effect fields. That is acceptable (same truth) but means the creation-time grade is advisory.
- `sprayTicketReworkHours` (`spray-ticket-terms.ts:222`) has no caller (finding T-2).

**Stage verdict: Partially functional.**
