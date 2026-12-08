# Findings and fixes

Ranked. Source-verified in the current tree. No source modified.

## T-01 (High) — Blank and vague tickets book and run identically

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/spray-ticket-terms.ts:528-571` (`extractSprayTicketFields`), `src/farmbench/tools/registry-work-orders.ts:127-143` (`strictPolicyFromInput`), `:1917-1949` (`createSprayWorkOrder` ticket gate), `:145-164` (`withStrictTicketPolicy`).
- **Why:** all five precision fields are optional; the `INCOMPLETE_TICKET` gate runs only when `ticketPolicy` is `strict`, and `strictPolicyFromInput` defaults to `advisory`. A blank ticket therefore books, activates and settles exactly like a complete one; only the drift multiplier differs at completion. `sprayTicketCompleteness` never gates booking.
- **Re-verified:** the ticket block is still `registry-work-orders.ts:1917-1949`; the strict gate at `:1920-1949`; `strictPolicyFromInput` `:127-143`; `withStrictTicketPolicy` persists the flag at `:145-164` and `:2138` (source-verified). Corrected scope: "run identically" overstates the defect at settlement. `sprayTicketDriftMultiplier` prices the ticket at completion (`crop-operations.ts:1163-1166`): blank = 1.0, vague = 1.5 (`VAGUE_HOURS_MULTIPLIER`, `task-assignments.ts:202`), complete or specific = 0.75, complete + confirmed read-back = 0.5 (`spray-ticket-terms.ts:169-185`). Also, `strictTicketPolicy` is not write-only: `runScheduler` uses it to pause an order when the stop cutoff is exceeded during dispatch or activation (`scheduler/index.ts:627-660`, `:996-1010`, `:1304-1324`). The defect is therefore the **advisory default**, which books a blank/vague ticket and leaves the stop rule unenforced until after-the-fact pricing.
- **Exact fix:** make completeness a booking gate for at least `stopRule` + `mapRef` (or default `ticketPolicy` to `strict` for `spray_field`), returning `INCOMPLETE_TICKET` with `missing` and `enablingTool: spray_field`. Keep a documented opt-out for low-stakes passes.
- **Positive regression:** `spray_field` with no ticket fields returns `INCOMPLETE_TICKET` naming `mapRef, bufferM, stopRule, rateCardId, readBack`.
- **Negative regression:** a fully specified ticket with confirmed read-back books and its drift odds are 0.5× the blank-ticket odds.

## T-2 (Medium) — Vague-ticket rework hours have no consumer

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/spray-ticket-terms.ts:222-238` (`sprayTicketReworkHours`).
- **Why:** a grep over `src/farmbench` finds only the definition; no caller feeds it into labour hours, cost or scheduling. The documented vague-ticket rework cost is therefore not an implemented loop.
- **Re-verified:** definition at `spray-ticket-terms.ts:222-238`; the only match in `src/farmbench` is that definition (source-verified).
- **Exact fix:** call `sprayTicketReworkHours` from spray completion (or the scheduler capacity path) and charge the hours to the operator/day or the rebook cost; or delete the helper and its doc claim.
- **Positive regression:** a vague ticket at completion adds the drawn rework hours to the worker/day record.
- **Negative regression:** a specific ticket adds zero rework hours.

## T-3 (Medium) — Read-back identity and day are not validated or consumed

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/spray-ticket-terms.ts:106-108` (`isReadBackConfirmed`), `:480-521` (`parseSprayReadBack`).
- **Why:** the parser accepts `day` and `operatorId`, but completeness and the drift multiplier only look at `confirmed`. A read-back claiming confirmation with a wrong day or a non-existent operator receives the full 0.5 drift benefit, so read-back is an unchecked caller assertion.
- **Re-verified:** `isReadBackConfirmed` `:106-108`; `parseSprayReadBack` `:480-521` (the original cited `:500-520` is now the day/operator parsing tail); `sprayTicketCompleteness` `:66-103`. The only other consumer of the read-back is `certifications.ts:316-319`, which also checks only `readBack?.confirmed === true` for the low-drift pollinator certificate; `day` and `operatorId` have no consumer anywhere (source-verified).
- **Exact fix:** when scoring, require `readBack.day === order day` and `readBack.operatorId` to name the bound operator (or omit both fields from the schema). Return a specific code such as `READ_BACK_MISMATCH`.
- **Positive regression:** read-back with the correct day/operator yields multiplier 0.5.
- **Negative regression:** read-back with day+1 or an unknown operator yields no read-back credit and a `READ_BACK_MISMATCH` warning.

## T-4 (Low) — Read-back day rejects day 0 but accepts any later day

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/spray-ticket-terms.ts:500-507`.
- **Why:** validation is only `isSafeInteger && >= 1`; it neither bounds the day to the run horizon nor compares it to the order. This is the schema half of T-3 and is listed separately for the parser fix.
- **Re-verified:** `spray-ticket-terms.ts:502-507` (source-verified).
- **Exact fix:** validate `1 <= day <= TICKS/365 horizon` at parse and defer identity to T-3.
- **Positive regression:** current-day read-back parses.
- **Negative regression:** day 100000 is refused.

## New findings (enhancement pass)

### NEW-01 (Medium) — Caller-supplied ticket buffer can zero out drift exposure

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/spray-ticket-terms.ts:535-545` (`extractSprayTicketFields` buffer validation), `src/farmbench/engine/crop-interventions.ts:356-364` (`sprayPassGeometry` input), `src/farmbench/engine/weather.ts:1596-1603` (`driftDepositionFactor`).
- **Why:** the ticket `bufferM` is validated only as finite and non-negative, then used as the base setback for drift geometry. `driftDepositionFactor` returns 0 whenever the target distance is at or inside the buffer. A ticket writer can therefore claim an arbitrarily large buffer (e.g. `bufferM: 1e9`) and suppress every neighbour drift complaint without changing the actual application. The label buffer is the legal floor, but the ticket value overrides it in this path (`effectData.bufferM ?? CROP_PROTECTION_LABELS[...]?.bufferM ?? 0`), and the pollinator certificate only requires `>= 15` (`certifications.ts:303-317`).
- **Exact fix:** clamp the ticket buffer to the catalog label buffer (or reject values above it), and validate it against the actual field-to-sensitive-neighbour distance before use; use the label buffer as the geometry authority and treat the ticket value as an additional no-spray constraint that cannot exceed what is physically applied.
- **Positive regression:** a ticket buffer equal to the label buffer produces the same deposition as a ticket with no buffer.
- **Negative regression:** a ticket buffer larger than the nearest sensitive neighbour distance is rejected (or clamped with an explicit warning) instead of zeroing deposition.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| T-01 | Confirmed - booking gate still strict-only; scope corrected (drift odds differ, strict mode also arms scheduler stop pauses) |
| T-2 | Confirmed - still no caller |
| T-3 | Confirmed - read-back day/operator still unconsumed |
| T-4 | Confirmed - day has no upper bound |
| NEW-01 | New - ticket buffer is caller-trusted in drift geometry |

Counts: 4 confirmed / 0 corrected / 0 invalidated / 1 new. Runtime not
re-probed; all dispositions are source-verified.
