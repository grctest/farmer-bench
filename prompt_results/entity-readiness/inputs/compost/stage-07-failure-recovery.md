# Stage 07 — Failure modes and recovery

**Stage verdict: partially functional.** Unknown product, unknown field, record
cap, insufficient funds and duplicate application are specific, non-destructive
and recoverable. Two paths fail the gate: out-of-window is a registered-code
miss → `HARNESS_ERROR` (C-1), and "insufficient inventory" is never surfaced
because the tool always cash-buys (partial inventory silently double-charges,
C-5). Forged rate/price keys are ignored (no mint) but not echoed (L-2).

## Evidence matrix

| Failure scenario | Result | Evidence class | Source |
|---|---|---|---|
| Insufficient cash | pass — `INSUFFICIENT_FUNDS` (canonical `INSUFFICIENT_CASH`), state unchanged | source-verified | `soil-amendments.ts:295-300`; `tool-codes.ts:69` |
| Insufficient inventory | **not reachable** — tool never passes `requireInventory`; partial lots ignored (C-5); `MISSING_INVENTORY` unregistered (L-1) | source-verified | `soil-amendments.ts:113-152`, `:283-294`; `registry/soil-amendments.ts:63` |
| Out-of-window application | **fail** — returns `OUT_OF_WINDOW`, unregistered → `HARNESS_ERROR` (C-1) | source-verified | `soil-amendments.ts:236-238`; `dispatcher.ts:1607-1625` |
| Unknown field | pass — `UNKNOWN_FIELD`, state unchanged | source-verified | `:233-235` |
| Unknown/wrong product id | pass — `UNKNOWN_PRODUCT`, state unchanged | source-verified | `registry/soil-amendments.ts:57-61`; `soil-amendments.ts:239-242` |
| Wrong crop | n/a — compost has no crop selector; all annual crops accepted, stage gate only | source-verified | `soil-amendments.ts:108-111` |
| Wrong unit | prevented — inventory must be `unit === 'acre'`; purchase unit comes from catalog; caller cannot set unit | source-verified | `soil-amendments.ts:124`; `input-market.ts:914` |
| Caller-forged rate/price/quantity | ignored (no mint), but **not echoed** in `ignoredArgs` (L-2) | source-verified | handler echo list `registry/soil-amendments.ts:28-36`; validation admits keys |
| Duplicate application (same day) | pass — idempotent no-op, `costCents: 0`, no second record | source-verified | `soil-amendments.ts:255-263` |
| Record cap (6 records) | specific `RECORD_CAP_EXCEEDED`, non-destructive, but unrecoverable on expiry (C-2) | source-verified | `soil-amendments.ts:254-256`; `invariants-extra.ts:566-580` |
| Rejected purchase posts nothing | pass | source-verified | `input-market.ts:616-870` precedes posting |
| Rollback on handler throw | pass — dispatcher classifies, no state commit | source-verified | `dispatcher.ts:1596-1615`, invariant check `:1650-1670` |

## End-to-end trace

- **Public tools:** `apply_soil_amendment` (validation + handler),
  `order_input`, `get_amendment_status`.
- **Dispatcher:** `validateToolArgs` → `normalizeToolArgKeys` → handler; on a
  non-`OK` handler result the original state is returned and invariants are not
  committed; `envelope` calls `requireToolResultCode(canonical)` (`dispatcher.ts:741`).
- **Handler:** `soilAmendmentToolEntries`; every rejection returns
  `{ state, code, data: { fieldId, amendmentId } }`, preserving state.
- **Engine mutation:** only on the success path (`fields`, `ledger`,
  `inventory`, `finance.cashCents`).
- **Scheduler/Night caller:** none; failures are synchronous.
- **Persisted state:** unchanged on every rejection path (source read).
- **Ledger/NAV:** no posting on rejection.
- **Observation/alerts:** none for failed attempts; the agent can retry.

## Notes

- `INSUFFICIENT_FUNDS` is canonicalized to `INSUFFICIENT_CASH` by
  `canonicalToolCode`, so the caller sees the canonical code and the CLI message.
- The same-day idempotency check runs after the cap and window checks, so a
  duplicate on a full/out-of-window field is refused before the no-op path.
- According to the prompt's prior notes, C-1/C-2/C-5 were left open; this audit
  re-confirms them from current source.
- Runtime path not probed.

