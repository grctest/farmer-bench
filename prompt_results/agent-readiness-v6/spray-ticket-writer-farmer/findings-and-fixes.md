# Findings and fixes

Ranked. Source-verified in the current tree. No source modified.

## T-01 (High) — Blank and vague tickets book and run identically

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/spray-ticket-terms.ts:523-571` (`extractSprayTicketFields`), `src/farmbench/tools/registry-work-orders.ts:127-143` (`strictPolicyFromInput`), `:1917-1949` (`createSprayWorkOrder`).
- **Why:** all five precision fields are optional; the `INCOMPLETE_TICKET` gate runs only when `ticketPolicy` is `strict`, and `strictPolicyFromInput` defaults to `advisory`. A blank ticket therefore books, activates and settles exactly like a complete one; only the drift multiplier differs at completion. `sprayTicketCompleteness` never gates booking.
- **Exact fix:** make completeness a booking gate for at least `stopRule` + `mapRef` (or default `ticketPolicy` to `strict` for `spray_field`), returning `INCOMPLETE_TICKET` with `missing` and `enablingTool: spray_field`. Keep a documented opt-out for low-stakes passes.
- **Positive regression:** `spray_field` with no ticket fields returns `INCOMPLETE_TICKET` naming `mapRef, bufferM, stopRule, rateCardId, readBack`.
- **Negative regression:** a fully specified ticket with confirmed read-back books and its drift odds are 0.5× the blank-ticket odds.

## T-2 (Medium) — Vague-ticket rework hours have no consumer

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/spray-ticket-terms.ts:222-238` (`sprayTicketReworkHours`).
- **Why:** a grep over `src/farmbench` finds only the definition; no caller feeds it into labour hours, cost or scheduling. The documented vague-ticket rework cost is therefore not an implemented loop.
- **Exact fix:** call `sprayTicketReworkHours` from spray completion (or the scheduler capacity path) and charge the hours to the operator/day or the rebook cost; or delete the helper and its doc claim.
- **Positive regression:** a vague ticket at completion adds the drawn rework hours to the worker/day record.
- **Negative regression:** a specific ticket adds zero rework hours.

## T-3 (Medium) — Read-back identity and day are not validated or consumed

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/spray-ticket-terms.ts:106-108` (`isReadBackConfirmed`), `:500-520` (`parseSprayReadBack`).
- **Why:** the parser accepts `day` and `operatorId`, but completeness and the drift multiplier only look at `confirmed`. A read-back claiming confirmation with a wrong day or a non-existent operator receives the full 0.5 drift benefit, so read-back is an unchecked caller assertion.
- **Exact fix:** when scoring, require `readBack.day === order day` and `readBack.operatorId` to name the bound operator (or omit both fields from the schema). Return a specific code such as `READ_BACK_MISMATCH`.
- **Positive regression:** read-back with the correct day/operator yields multiplier 0.5.
- **Negative regression:** read-back with day+1 or an unknown operator yields no read-back credit and a `READ_BACK_MISMATCH` warning.

## T-4 (Low) — Read-back day rejects day 0 but accepts any later day

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/spray-ticket-terms.ts:500-507`.
- **Why:** validation is only `isSafeInteger && >= 1`; it neither bounds the day to the run horizon nor compares it to the order. This is the schema half of T-3 and is listed separately for the parser fix.
- **Exact fix:** validate `1 <= day <= TICKS/365 horizon` at parse and defer identity to T-3.
- **Positive regression:** current-day read-back parses.
- **Negative regression:** day 100000 is refused.
