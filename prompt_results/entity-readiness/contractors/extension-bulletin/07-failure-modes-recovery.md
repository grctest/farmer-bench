# Stage 7 — Failure modes and recovery

Evidence class: **source-verified**. Runtime probe: not performed.

| Failure mode | Handler behaviour | Recoverable / non-destructive |
|---|---|---|
| Unknown source id | `adviceSource` throws → caught; returns `UNKNOWN_ID` with `available` ids (`info-advice.ts` lines 480–487) | Yes; no state change |
| Caller-forged accuracy | `inputSchema` has `additionalProperties: false` and no `accuracy` key; accuracy comes from `PUBLISHED_ADVICE_SOURCES` | Yes; `VALIDATION_ERROR` (schema) or ignored |
| Negative owner-hour charge | Caller cannot set hours; `chargeAdviceHours` rejects `hours < 0` with `RangeError` (`market-advice.ts` line 204) | Yes |
| Duplicate read | `adviceRequestKeys` matches `year:day:source:topic[:subject]` → `DUPLICATE_ADVICE_REQUEST` (line 513) | Yes; no double charge; keys trimmed to `MAX_PENDING_ADVICE = 24` |
| Stale-lag action | `adviceReadId` past expiry → `STALE_ADVICE` with `expiresAt` + `enablingTool: 'get_advice'` (line 322); stale delivered `signalRef` → `STALE_ADVICE` from `adviceSaleDecision` | Yes |
| Unsupported topic | `INVALID_TOPIC` with `supported` list (line ~359); before any charge | Yes |
| Insufficient cash (paid only) | `INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'` and `requiredCents` (line 522); never reached at 0¢ | Yes |
| Daily hour cap | `NO_OPERATOR` with `workedHoursToday`, `requestedHours`, `limitHours: 16` (line 533) | **Not recoverable** without a daily reset — see `EB-04` / `EB-12` |
| Pre-delivery `signalRef` | `UNKNOWN_ID` (`adviceSaleDecision`), drops `dueAt` and `enablingTool` | Specific but not actionable — `EB-09` (Low) |

## Gate: observable and recoverable — PARTIAL

All rejection codes are specific and non-destructive; recovery is blocked by
the leaky owner-hour counter (`EB-04`) and the un-actionable pre-delivery
`signalRef` rejection (`EB-09`).
