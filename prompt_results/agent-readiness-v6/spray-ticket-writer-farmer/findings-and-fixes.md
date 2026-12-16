# Findings and fixes

## SW-1 (High) — Blank/vague tickets book and run by default (prior T-01)

- **Where:** `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` (strict branch at 1919-1935); `src/farmbench/engine/spray-ticket-terms.ts#sprayTicketCompleteness` (64).
- **Why:** completeness is only scored when `ticketPolicy`/`strictPolicy` is strict; otherwise the order books with whatever fields are present. `sprayTicketCompleteness` is a readout, not a gate.
- **Effect:** a ticket with no map reference, buffer, stop rule, rate card or read-back books and executes exactly like a complete one, differing only in drift odds. The persona's whole edge is optional.
- **Fix:** require at least a stop rule and confirmed read-back for a spray booking (or make strict the default), returning `INCOMPLETE_TICKET` with the missing list.
- **Positive regression:** blank ticket → `INCOMPLETE_TICKET` with all five fields listed and no state change.
- **Negative regression:** complete ticket → `OK` and persisted effect data.

## SW-2 (High) — Read-back identity/day is caller-trusted

- **Where:** `src/farmbench/engine/spray-ticket-terms.ts#isReadBackConfirmed` (104), `#parseSprayReadBack` (478).
- **Why:** only `confirmed === true` counts; `day` and `operatorId` are shape-validated but never compared to `state.clock.day` or the operator bound to the order. A bare `readBack: true` is accepted.
- **Effect:** the best drift multiplier (0.5) is available from a fabricated read-back, so the ticket's honesty component is not enforced.
- **Fix:** at booking/activation require `readBack.day === clock.day` (or within one day) and `readBack.operatorId` to match the bound operator; reject otherwise with a specific code.
- **Positive regression:** matching day/operator → 0.5 multiplier.
- **Negative regression:** future day or unknown operator → refusal, multiplier not applied.

## SW-3 (Medium) — Vague-ticket rework hours are dead

- **Where:** `src/farmbench/engine/spray-ticket-terms.ts#sprayTicketReworkHours` (220).
- **Why:** no production caller.
- **Effect:** the seeded rework cost described by the helper never reaches capacity or cash; vague tickets only raise drift odds.
- **Fix:** call it in the spray completion path for vague tickets and book the hours against crew capacity (or delete the helper and correct the docs).
- **Positive regression:** a vague ticket books 0-2 seeded rework hours.
- **Negative regression:** a specific ticket books zero.

## SW-4 (Medium) — Instruction wording has no settlement consumer

- **Where:** `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` (1204); `registry-work-orders.ts:1919-1935`.
- **Why:** `instructionText` is not persisted into effect data, and the settlement call omits it.
- **Effect:** wording quality changes nothing after booking; only field completeness does.
- **Fix:** persist the instruction text (bounded) on the order and pass it to `sprayTicketDriftMultiplier` at settlement.
- **Positive regression:** a specific instruction yields the 0.75 multiplier without a full ticket.
- **Negative regression:** an empty instruction keeps the vague multiplier.

## SW-5 (Medium) — Mid-run stop requires an opt-in strict policy

- **Where:** `src/farmbench/engine/scheduler/index.ts#strictStopRuleBreach` (625-640).
- **Why:** the pause path checks `order.strictTicketPolicy === true`; standard orders ignore the cutoff until completion.
- **Effect:** an agent that writes a stop rule but not strict policy cannot stop during the pass, only discover the breach afterwards.
- **Fix:** honour a ticket stop rule whenever it is present, or state the strict requirement in the tool description and the stop status.
- **Positive regression:** a stop rule pauses the order in the phase the cutoff is exceeded.
- **Negative regression:** no stop rule still runs to completion.

## SW-6 (Low) — `bufferM` has two meanings

- **Where:** `src/farmbench/engine/spray-ticket-terms.ts#extractSprayTicketFields` (`bufferM` as ticket buffer); `src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer` (`bufferM` as distance-to-sensitive alias).
- **Fix:** remove `bufferM` from the distance aliases; keep it as the required setback.
- **Positive regression:** `bufferM` only raises the required setback.
- **Negative regression:** `distanceToSensitiveM` still sets distance.
