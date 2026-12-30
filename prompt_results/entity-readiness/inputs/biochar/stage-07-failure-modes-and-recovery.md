# Stage 7 — Failure modes and recovery

**Verdict: Partially functional** (most refusals are specific and non-destructive;
the out-of-window refusal becomes a harness error; insufficient inventory is not
a refusal at all; a duplicate is a silent success).

## Failure-mode matrix

| Case | Result code | State effect | Specific? | Recoverable? | Evidence class |
|---|---|---|---|---|---|
| Insufficient cash | `INSUFFICIENT_FUNDS` (aliased to `INSUFFICIENT_CASH`; registered) | none | yes | yes — `borrow_operating_line` / sell | source-verified |
| Insufficient inventory | falls through to the cash path (no refusal) | full cash debit, lot untouched (B-2) | **no** | partial — double charge | source-verified |
| `requireInventory` path | `MISSING_INVENTORY` (unregistered; never reached — no caller passes `requireInventory`) | none | dead code | n/a | source-verified (B-1/B-7) |
| Out-of-window (flowering/grain_fill/mature) | `OUT_OF_WINDOW` → dispatcher `HARNESS_ERROR` + harness fault | none | **no** (harness fault) | recoverable only by waiting, but attempt is now tainted | source-verified (B-1) |
| Wrong crop | no crop gate — any field is accepted | record applies | n/a | n/a | source-verified |
| Wrong unit | no unit argument; charge and inventory consumption always use `field.acres` and `unit === 'acre'`; other-unit lots are ignored | — | n/a | n/a | source-verified |
| Caller-forged rate/quantity | no rate or quantity argument; `soilMoistureMm`/`soilNSupplyLbAc`/`soilTempC`/`weatherRecord` echoed in `ignoredArgs` only | none | yes (echo) | yes | source-verified |
| Caller-forged `inventoryLotId` | advertised in schema; handler never passes it to the engine and does not echo it | ignored silently | **no** | yes (retry without it) | source-verified (B-7) |
| Unknown field | `UNKNOWN_FIELD` (registered) | none | yes | yes — `get_observation` | source-verified |
| Unknown product | `UNKNOWN_PRODUCT` (registered), returned by `isAmendmentId` | none | yes | yes — `get_input_market` | source-verified |
| Record cap (6 records) | `RECORD_CAP_EXCEEDED` (registered) | none | yes | cyclic forever — no pruning (B-5) | source-verified |
| Duplicate same-day | `OK`, `costCents: 0`, no new record | none | **no** | yes | source-verified (B-9) |
| Same-day `overApplicationPenaltyCents` | stored on record and reported | penalty charged | yes | n/a | source-verified |

## Full trace

1. **Boundary validation** (`validateToolArgs`): closed schema rejects unknown
   properties and wrong types with `VALIDATION_ERROR`; missing required keys are
   not enforced (no `required` list), so a missing `amendment_id` reaches the
   handler and returns `UNKNOWN_PRODUCT`, a missing `field_id` returns
   `UNKNOWN_FIELD`.
2. **Handler ordering** (`applySoilAmendment`):
   field existence → window → profile/catalog price → record cap → same-day
   idempotency → active-count/penalty → inventory consume → cash check → ledger.
   All failure branches return the input `state` unchanged (non-destructive).
3. **Dispatcher** (`runner/dispatcher.ts`): post-handler
   `isKnownToolCode(result.code)` check (L1615). `OUT_OF_WINDOW` and
   `MISSING_INVENTORY` are absent from `tools/tool-codes.ts`, so both become
   `HARNESS_ERROR` envelopes and append a harness fault to the session.
   `toolStatusForCode` would also classify an unknown code as `'error'` rather
   than `'rejected'`.
4. **Invariants** run on the next state and reject malformed amendments.
5. **Recovery paths** exist for cash (`borrow_operating_line`, sales), product
   (`get_input_market`), field (`get_observation`), but not for the
   `OUT_OF_WINDOW` harness fault or the permanently capped record list.

## Gate result

- **Specific and non-destructive**: yes for cash/unknown/cap/forged-rate;
  no for out-of-window (B-1), duplicate (B-9), `inventoryLotId` (B-7).
- **Recoverable**: yes for the ordinary refusals; the harness fault is the
  blocker.
