# 7. Failure modes and recovery

## Scope

Enumerate insufficient inventory or cash, out-of-window application, wrong crop
or unit, caller-forged rate, and duplicate application. Verify each rejection is
specific, non-destructive and recoverable.

## Reality matrix

| Failure | Path | Result | Non-destructive | Recoverable | Class |
|---|---|---|---|---|---|
| Insufficient cash | `applySoilAmendment`: `state.finance.cashCents < cashRequiredCents` → `{ok:false, code:'INSUFFICIENT_FUNDS'}` | Dispatcher aliases to `INSUFFICIENT_CASH` (registered), status `rejected`, `rawCode: INSUFFICIENT_FUNDS` | Yes — returns original state | Yes — free cash / buy fewer acres | `source-verified` |
| Insufficient inventory (partial lot) | `consumeAmendmentInventory` returns `null`; `requireInventory !== true`, so the handler silently charges full cash instead of rejecting | `OK`, full cash charge, partial lot retained | Yes (no corruption) | Yes, but agent is not told | `source-verified` (BIO-12) |
| Insufficient inventory with `requireInventory` | `{ok:false, code:'MISSING_INVENTORY'}` | `MISSING_INVENTORY` is **not** registered in `tool-codes.ts` → would become `HARNESS_ERROR` | Yes | Same as BIO-1 | `source-verified`; unreachable from the public tool (no caller passes `requireInventory`) |
| Out-of-window (flowering / grain_fill / mature) | `amendmentApplicationInWindow` → `{ok:false, code:'OUT_OF_WINDOW'}` | `OUT_OF_WINDOW` is **not** registered → dispatcher emits `HARNESS_ERROR` and records a harness fault (`dispatcher.ts:1615`) | Yes — state unchanged | Yes — retry in a valid stage, but the agent sees a fault not a rejection | `source-verified` (BIO-1) |
| Wrong crop / no crop | No crop gate exists; an application to any field (including a field with no stand) is accepted | `OK` | n/a | n/a | `source-verified` — acceptable for these biologicals, not a rejection |
| Wrong unit | `consumeAmendmentInventory` matches only `lot.unit === 'acre'`; a non-acre lot is ignored and the cash path is used | `OK` charging cash | Yes | Yes | `source-verified` |
| Caller-forged rate / price / quantity | Schema is closed (`additionalProperties: false`); handler reads only `fieldId`/`amendmentId`; price comes from catalog; acres from the field | No caller value can change the charge or the effect | n/a | n/a | `source-verified` |
| Duplicate application (same id, same day) | Idempotency guard in `applySoilAmendment` returns `{ok:true, costCents:0}` unmutated | `OK`, `costCents: 0` | Yes | Yes | `source-verified` |
| Record cap reached | `records.length >= 6` → `RECORD_CAP_EXCEEDED` (registered) | `rejected` | Yes | **No** — expired records are never pruned, so once six lifetime applications exist the field is permanently blocked (BIO-3) | `source-verified` |
| Unknown product / unknown field | `UNKNOWN_PRODUCT` / `UNKNOWN_FIELD` (both registered) | `rejected` | Yes | Yes | `source-verified` |

## Notes

- `INSUFFICIENT_FUNDS` → `INSUFFICIENT_CASH` is an intentional alias
  (`src/farmbench/tools/tool-codes.ts:69`); the response carries `rawCode`.
- `OUT_OF_WINDOW` and `MISSING_INVENTORY` are missing from
  `TOOL_RESULT_CODE_LITERALS` / `CANONICAL_TOOL_ERROR_CODES` /
  `BOUNDARY_RESULT_CODES` / `ERROR_CODE`; `isKnownToolCode` therefore returns
  false and `dispatcher.ts:1615` pushes a `HARNESS_ERROR`.
- No state is mutated before any of the rejections above, so all failures are
  non-destructive; the defects are classification (`BIO-1`, `BIO-16`), silent
  fallback (`BIO-12`) and permanent blocking (`BIO-3`).
- **BIO-16 (Low):** `apply_soil_amendment`'s generated schema has
  `required: null` (no required field list) and `get_amendment_status` likewise;
  a call missing `fieldId` or `amendmentId` yields `UNKNOWN_FIELD` /
  `UNKNOWN_PRODUCT` rather than `VALIDATION_ERROR`.

## End-to-end trace (stage 7)

| Gate | Evidence |
|---|---|
| Exposed | All paths enter via the two registered amendment tools. |
| Reachable | Every failure case is reachable with normal tool calls (except `MISSING_INVENTORY`). |
| Executed | Rejections are produced by early returns in `applySoilAmendment`; duplicates by the idempotency guard. |
| Effective | State is unchanged on every rejection (verified by code path: all `ok:false` arms return `state`). |
| Observable | Rejections return codes; `OUT_OF_WINDOW` is misclassified as `HARNESS_ERROR`. |
| Settled | No ledger posting on rejection. |
| Repeatable | All recoverable except the 6-record permanent cap. |

## Verdict (stage 7)

**Partially functional** (source-verified). Most rejections are specific and
non-destructive; `OUT_OF_WINDOW` is misclassified (BIO-1), partial inventory is
silently bypassed (BIO-12), and the record cap is unrecoverable (BIO-3).
