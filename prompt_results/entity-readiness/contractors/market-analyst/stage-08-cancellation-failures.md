# Stage 8 — Cancellation, penalties, and failure modes

## Stage verdict

**Partially functional.** Failure paths are specific enough for cash, unknown id and owner hours, are non-destructive, and never mint cash; but there is no cancellation action and no `WRONG_PHASE`, stale-topic or duplicate-request rejection code, because those conditions are not modelled.

## Persona question

Is there a defined non-destructive outcome for cancelling or failing a request? Are rejection codes specific and recoverable? Can any path charge the fee while dropping the report, or leave cash/NAV corrupted?

## Evidence matrix

| Trace element | Evidence (exact symbol, file:line) | Evidence class |
|---|---|---|
| Public tool / action + schema | `get_advice` only; no `cancel_advice` or `action` enum in handler (`info-advice.ts:44-54`) | source-verified |
| Registration / availability predicate | phase `*` `info-advice.ts:51` → no `WRONG_PHASE` possible | source-verified |
| Handler | `UNKNOWN_ID` `:103-112`; `INSUFFICIENT_FUNDS` `:119-128`; `NO_OPERATOR` `:129-141`; success `:254-271` | source-verified |
| Engine mutation | rejected branches return `state` unchanged; success mutates ledger/cash/hours/visits `:205-252` | source-verified |
| Scheduler / Night caller | none (`tick.ts:26-43`) | source-verified |
| Persisted state + invariants | unchanged state on rejection; cash invariant `invariants.ts:699-700` | source-verified |
| Observation / alert | rejection data includes `requiredCents`, `publishedCostCents`, `available`, `workedHoursToday`, `requestedHours`, `limitHours` (`info-advice.ts:110,123-126,135-139`) | source-verified |
| Ledger / NAV settlement | no posting on rejection; `postLedgerEntry` called only after all guards `:205-224` | source-verified |
| Exact source symbols | `toolStatusForCode`, `classifyToolError`, `ToolInputError`, `assertStateInvariants` | source-verified |

## Full trace

**Public tool / action and exact schema.** There is no `action` parameter to `get_advice` — `source`/`topic` select a paid vs. free read. No cancellation tool is registered for advice anywhere (repo-wide scan of `tools/registry/**`), so a request cannot be withdrawn. Requests are synchronous, so there is no window in which to cancel.

**Registration/availability.** `phase: '*'` means the tool is never phase-locked; a `WRONG_PHASE` code for advice cannot occur. The audit's requested wrong-phase guard is therefore structurally absent rather than failing (MA-07).

**Handler failure codes.**
- Unknown source → `UNKNOWN_ID` with `available` list (`info-advice.ts:103-112`); deterministic lookup via `adviceSource` (`info-network.ts:132-140`) throws `RangeError` which the handler catches locally.
- Cash shortfall → `INSUFFICIENT_FUNDS` with `requiredCents` and `publishedCostCents` (`:119-128`), so the agent sees the true charge before paying.
- Owner-hour shortfall → `NO_OPERATOR` with `workedHoursToday`, `requestedHours`, `limitHours` (`:129-141`).

All three return the original `state` object and no ledger entry. `toolStatusForCode` (`registry-types.ts:334-352`) maps them to `rejected` (not `error`), so they are recoverable by supplying a valid source, earning cash, or waiting for the next day's hour reset. Dispatcher-level input failures are normalized by `validateToolArgs` (`tool-validation.ts:39-71`) and `classifyToolError` → `VALIDATION_ERROR`/`HARNESS_ERROR` (`info-advice.ts` handler throws are minimal; the handler itself catches the source lookup).

**Engine mutation / settlement.** `postLedgerEntry` is called only after every guard passes (`:205-224`), and `finance.cashCents` is refreshed from the ledger (`:232`). There is no path that charges then drops the report: the OK result always includes `observation` (`:270`). No refund or cash mint exists on any branch. **Pass.**

**Scheduler/Night, invariants, observation.** None of the rejection branches changes state, so the invariant hub (`invariants.ts`) sees identical state; `assertStateInvariants` runs on the next `runTick` (`tick.ts:102-104`) and cannot be breached by a failed advice call. Rejection data is specific and actionable, though it does not name an enabling tool.

## Positive and negative regression scenarios

- **Positive:** Set cash to 49,999¢ and call `get_advice source=market_analyst`; assert `INSUFFICIENT_FUNDS`, `requiredCents: 50000`, unchanged cash/NAV/ledger length, and status `rejected`. Assert the same for an unknown source and for `workedHoursToday = 16`.
- **Negative (guard completeness):** Assert that no `STALE_ADVICE`, `DUPLICATE_ADVICE_REQUEST` or `WRONG_PHASE` code is producible today (the defect). After the fix, a duplicate same-day request and a stale artifact must each return a specific `rejected` code with zero posting and unchanged cash/NAV; a cancelled pending request must leave cash intact.

## Stage findings

MA-07 (Medium — thin rejection taxonomy, conditional hour charge), MA-03 (High — duplicate request has no rejection path), MA-02 (High — no pending request to cancel). See [findings-and-fixes.md](findings-and-fixes.md).
