# Stage 7 — Failure modes and recovery (`compost`)

Result: **partially functional**. Evidence class: **source-verified**; runtime behavior **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | pass | Same tool surface; rejection codes must be registered (F-01). |
| Reachable | pass | Guards fire before any mutation. |
| Executed | **FAIL (F-01)** | Dispatcher converts unregistered `OUT_OF_WINDOW`/`MISSING_INVENTORY` into `HARNESS_ERROR` and records a harness fault. |
| Effective | pass | All guards return unchanged state; no destructive partial writes. |
| Observable | partial | No reason/window/enabling tool on the out-of-window rejection (F-01/F-03). |
| Settled/durable | pass | Rejected calls post nothing. |
| Repeatable/economical | pass | Retry paths work for registered codes; expired-record cap lockout remains (F-04). |

## Complete trace / enumerated failure modes

- **Public tool/action + schema:** `apply_soil_amendment` (F-02 schema gap), `get_amendment_status`.
- **Registration / availability:** `soilAmendmentToolEntries`; `TOOL_RESULT_CODES`/`DOMAIN_REJECTION_CODES`
  in `tools/tool-codes.ts` (where F-01 lives).
- **Handler / engine (`engine/soil-amendments.ts#applySoilAmendment`):**

| Scenario | Engine result | State effect | Recoverable? | Source symbol |
|---|---|---|---|---|
| Insufficient cash (`cashCents < cashRequiredCents`) | `INSUFFICIENT_FUNDS` (registered domain rejection) | unchanged | yes — borrow/reduce acres | `applySoilAmendment` line 299 |
| Insufficient inventory with `requireInventory:true` | `MISSING_INVENTORY` (**unregistered → F-01**) | unchanged | only after F-01 fix | line 292 |
| Out-of-window stage | `OUT_OF_WINDOW` (**unregistered → F-01**) | unchanged | only after F-01 fix | lines 236–238; `AMENDMENT_OUT_OF_WINDOW_STAGES` |
| Wrong/unknown crop unit or product | `UNKNOWN_PRODUCT` / `UNKNOWN_ID` (registered) | unchanged | yes — valid id | handler `isAmendmentId`; inventory requires `unit === 'acre'` |
| Caller-forged rate | no rate argument exists; whole-field `acres × catalog price` | n/a | n/a | no price/rate arg on tool |
| Duplicate application (same id + year/day) | `OK`, `costCents: 0`, unchanged state (idempotent) | unchanged | yes | lines 254–263 |
| Record cap full | `RECORD_CAP_EXCEEDED` (registered) | unchanged | blocked until F-04 pruning | lines 247–250 |
| Unknown field | `UNKNOWN_FIELD` (registered) | unchanged | yes — valid field id | line 235 |

- **Dispatcher gate:** `runner/dispatcher.ts#invokeToolCore` lines 1575–1588 —
  `if (!isKnownToolCode(result.code))` → `pushHarnessError(..., 'result-code:<name>')` and a
  `HARNESS_ERROR` envelope. `registry-types.ts#toolStatusForCode` returns `'error'` for both literals.
  `providers/session.ts#runProviderDay` line 1358 — any harness fault returns
  `result('agent_failure','harness_error')` for the day. This is F-01's full blast radius.
- **Scheduler/Night caller:** none; guards are synchronous.
- **Persisted state / invariants:** unchanged on rejection; invariants validate any successful record.
- **Observation/alert:** over-applied/expiry alerts (stage 6); no window disclosure (F-03).
- **Ledger/NAV settlement:** rejected calls post nothing (verified: all guards precede
  `postLedgerEntry`).
- **Exact symbols:** `engine/soil-amendments.ts#applySoilAmendment/#consumeAmendmentInventory`,
  `tools/tool-codes.ts#TOOL_RESULT_CODES/#DOMAIN_REJECTION_CODES/#isKnownToolCode`,
  `runner/dispatcher.ts#invokeToolCore`, `providers/session.ts#runProviderDay`.

## Recovery assessment

Every guard is non-destructive. The only true recovery break is F-01: an ordinary agent mistake
(late application) or a `requireInventory` shortfall is escalated from a retryable domain rejection to
a harness fault, changing the attempt outcome. F-04 can make a field permanently unable to accept a new
amendment after its 6 record slots fill with expired records. F-06 hides a partial-inventory shortfall.
Fixes and regression scenarios in [findings-and-fixes.md](findings-and-fixes.md).
