# Stage 7 — Cancellation, penalties and failure modes

**Stage verdict: Partially functional** — all documented rejection paths fail closed without charge or mint, and no reply can arrive early; there is no explicit cancellation/recall of a booked consult (finding `VET-08`, Low).

## Public tool / action and exact schema

`manage_consultation action=request|status`; rejections are returned as `ConsultationResult` codes (`engine/consultation.ts:150-162`) mapped to tool result codes via the dispatcher. No cancellation action exists in the schema.

## Registration / availability predicate

As stage 1; `status` is available in the same M/A/E window and is read-only.

## Handler / engine mutation

- Out-of-scope topic → `VALIDATION_ERROR` with `{field:'topic',reason:'topic outside specialist scope'}` (`consultation.ts:196-208`); unknown topic → `VALIDATION_ERROR` (`:193-195`); unknown specialist → `UNKNOWN_PRODUCT` (`:190-192`).
- Short brief → `VALIDATION_ERROR` (`:209-212`); both caps → `RECORD_CAP_EXCEEDED` (`:213-222`); insufficient cash → `INSUFFICIENT_FUNDS` (`:223-226`). Every one returns the input `state` unchanged — no charge, no record.
- No conflict of interest (`conflict:false`, `consultation.ts:23`), so the only downgrade trigger is low confidence → `seek_second_opinion` (`:319-322`); a conflict-driven redirect cannot occur for the vet.
- No early reply: `advanceConsultationNight` guards on `now >= arrival` and `suggestion === undefined` (`:291-297`) and is the sole writer of `suggestion`.
- No cash mint: all fee postings are balanced debits to expense accounts and credits to `cash` (`consultation.ts:246-262`, `registry-livestock-husbandry.ts:860-868`).
- Recovery: a rejected request leaves budget and cash intact so the agent can retry with a valid brief/topic. A booked consult cannot be cancelled or refunded before its reply; only a fresh request is possible (finding `VET-08`).

## Scheduler / Night caller

`engine/finance-system.ts:139`; Night resolution happens once per due record (guarded by `suggestion !== undefined`), so a second Night cannot re-emit `CONSULT_REPLY_READY` (`consultation.ts:326-330`).

## Persisted state and invariants

No partial state on rejection (same `state` object returned); `assertConsultationState` rejects invalid records (`invariants-extra.ts:1006-1044`).

## Observation / alert

Rejections carry `data` detail (`tools/registry/consultation.ts:58-62`); no misleading "paid" result on failure.

## Ledger / NAV settlement

No ledger entry on any rejection; no refund path exists for a successful booking.

## Exact source symbols

| Symbol | File:line |
|---|---|
| `ConsultationResult` failure arm | `src/farmbench/engine/consultation.ts:150-162` |
| Rejection guard ladder | `src/farmbench/engine/consultation.ts:190-226` |
| `seek_second_opinion` branch | `src/farmbench/engine/consultation.ts:318-322` |
| One-time reply notice guard | `src/farmbench/engine/consultation.ts:291-297`, `326-343` |
| Tool result mapping | `src/farmbench/tools/registry/consultation.ts:58-62` |

## Evidence matrix

| Gate | Check | Result | Evidence class |
|---|---|---|---|
| Reachable | Correct reroute after rejection | Pass | source-verified |
| Executed | Rejection is non-destructive | Pass | source-verified |
| Effective | No early reply, no conflict redirect, no mint | Pass | source-verified |
| Observable | Rejection code/data specific | Pass | source-verified |
| Settled | No charge on failure | Pass | source-verified |
| Recoverable | Retry works; cancellation absent | Partial | source-verified |

## Regression scenarios

- **Positive:** After an out-of-scope `topic:'crop'` rejection, an identical request with `topic:'health'` succeeds and charges exactly once; a short brief retried with ≥12 chars succeeds.
- **Negative:** Calling `advanceConsultationNight` twice on the same resolved record adds no second notice and does not change the suggestion; a caller argument `costCents:0` is not present in the schema and cannot reduce the 25,000¢ debit.

Runtime: **not re-probed**. See `VET-08` in `findings-and-fixes.md`.
