# Stage 6 — Rejection vs cap

A cap must not be misclassified as a rejection that increments a strike counter.

## Intent (docs)

`lat.md/error-model.md` describes rejections and three-strike lockout.

## Source-verified

- `record_ancillary_income` returns `code: 'OK'` for capped calls (`finance.ts:2354-2373`), including when `dominanceBlocked` is true and `recordedCents` is 0 (the no-op branch at `:2207-2227` also returns `OK`).
- Genuine refusals in the same handler use distinct codes: `OWNER_CAPABILITY_BLOCKED` (`:1962`), `NO_OFFER` (`:1984,2019,2055,2067`), `LICENCE_REQUIRED` (`:2042`), `NO_WORK_EVIDENCE` (`:2083`), `CAPACITY_EXCEEDED` (`:2103`), `UNKNOWN_NEIGHBOUR` (`:2186`).
- `dispatcher.ts#invokeToolInternal:1562-1572` derives `ok` from `toolStatusForCode(result.code)` and increments `failureCounts` only when `!ok`. Since `OK` is an ok status, a capped call never increments a strike.

## Verdict

**Functional.** The suspected "cap counted as rejection" seam is absent in current source; a repeated capped call cannot accumulate strikes through this handler.
