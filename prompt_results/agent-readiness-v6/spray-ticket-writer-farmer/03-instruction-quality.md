# Stage 3 - Instruction quality

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Partially functional.** Wording is scored, persisted and audited, and it
has one live consumer - same-day crew-capacity clarity. It does not reach
spray settlement: the drift multiplier call omits the instruction text, and
the helper that would combine them has no caller. Ticket *completeness* is
what prices spray drift, not wording.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Engine mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `spray_field` instructionText / ticketPolicy | `field-work.ts:369-380` | `createSprayWorkOrder` | - | - | - | - | - | `registry-work-orders.ts:1920-1949` | source-verified |
| Executed | strict booking gate | - | `scoreSprayTicketInstruction` | refuses `INCOMPLETE_TICKET` | - | - | missing fields + advice | - | `spray-ticket-terms.ts:134-161` | source-verified |
| Executed | instruction audit | `instructionText`/`instruction` alias | `appendInstructionAudit` | order seam + audit row | capacity reads audits | `instructionAuditId`, `vagueFlag` | - | - | `registry-work-orders.ts:1071-1148`; `task-assignments.ts:814-826` | source-verified |
| Effective | crew clarity | - | `capacityResourcesForState` | `clarityFactor = 1/(1+vagueShare*0.5)` | `runScheduler` | same-day audit rows only | capacity readout | indirect cost | `src/farmbench/engine/scheduler/capacity.ts:378-390` | source-verified |
| Effective (spray) | drift odds | ticket fields only | `sprayTicketDriftMultiplier` | multiplier 0.5/0.75/1.5/1 | `applySprayWorkOrder` | `effectData` | drift complaint | complaint standing | `crop-operations.ts:1215-1218`; `spray-ticket-terms.ts:169-185` | source-verified |
| Not wired | apply-term helper | - | `applySprayTicketDriftTerm` | none | none | - | - | - | `spray-ticket-terms.ts:188-215` (no caller) | source-verified |
| Not wired | rework hours | - | `sprayTicketReworkHours` | none | none | - | - | - | `spray-ticket-terms.ts:222-238` (no caller) | source-verified |

## Trace

- `scoreSprayTicketInstruction` mirrors the spray-guard chore through
  `scoreTaskInstruction`: wording is the instruction, zone (else field) the
  target, the ticket cutoff the stop rule, and `spray_guard` is a critical
  kind, so a missing cutoff is `no_stop_rule` (`spray-ticket-terms.ts:134-150`).
  Wording is vague below 16 characters or 4 words (`task-assignments.ts:205-207`).
- Under `policy: 'strict'` it also requires all five precision fields and
  returns `INCOMPLETE_TICKET` with the missing list and `enablingTool:
  'spray_field'` (`spray-ticket-terms.ts:151-160`); the booking handler turns
  that into a refusal before any order is made
  (`registry-work-orders.ts:1936-1948`).
- The written instruction is persisted on the order and in
  `instructionAudits` with a `vagueFlag` (`registry-work-orders.ts:1071-1148`).
  `capacityResourcesForState` reads the same-day audits and applies
  `clarityFactor` to effective crew hours (`capacity.ts:378-390`), so vague
  wording does have a live, but non-spray, consequence.
- Spray settlement calls `sprayTicketDriftMultiplier({fieldId, effectData})`
  only (`crop-operations.ts:1215-1218`). Inside, `instructionText` is
  `undefined`, so `scoreSprayTicketInstruction` always scores the empty
  string: a ticket that is not complete can never be graded "specific" no
  matter how well it is written. Only completeness and a confirmed read-back
  move the multiplier (0.5 / 0.75 / 1.5 / 1).
- `applySprayTicketDriftTerm` - the composition helper that would feed a
  real wording into a base probability - has no caller
  (`spray-ticket-terms.ts:188-215`), and `sprayTicketReworkHours` has none
  either (`spray-ticket-terms.ts:222-238`).

## Findings

- **SP-02 (Medium).** Stored wording never reaches spray drift pricing; a
  complete ticket with a so-so note earns the same 0.75 as a complete ticket
  with a precise one. Fix: pass `instructionText: order.instructionText` at
  `crop-operations.ts:1215` (and consume `applySprayTicketDriftTerm`), so the
  "specific" tier is reachable from wording.
- **SP-01 (High, cross-reference).** The strict gate is opt-in.
- **SP-07 (Low).** `sprayTicketReworkHours` is dead code; either wire it to a
  priced rework cost or delete it.
