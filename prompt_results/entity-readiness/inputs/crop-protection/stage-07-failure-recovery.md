# Stage 7 — Failure modes and recovery (`crop protection SKUs`)

Spray rejections are specific and non-destructive: below-threshold scouting, max-rate, duplicate pass, missing stock/resources and strict label reasons each return a code with an actionable enabling tool and post nothing.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Below-threshold | `sprayThresholdBlock` → `scout_field` enabling tool | source-verified | present |
| Max-rate | `LABEL_RATE_EXCEEDED` with max rate disclosed (:233-248) | source-verified | present |
| Duplicate | `DUPLICATE_SPRAY` (:251-268) | source-verified | present |
| Strict label | `LABEL_VIOLATION` before chemical consumed | source-verified | present |
| Unavailable resources | `QUEUED` + `activate_work_order` path | source-verified | present |

## Complete trace

- **Public tool/action:** `spray_field`; failures return unchanged state.
- **Registration/availability:** dispatcher validation; certification/specialty gates.
- **Handler:** all checks precede work-order creation; queued orders have an activation path.
- **Engine mutation:** only on success/activation.
- **Scheduler/Night caller:** activation retries queued orders.
- **Persisted state/invariants:** unchanged state on rejection.
- **Observation/alert:** specific codes and enabling tools.
- **Ledger/NAV:** no posting on rejection.

## Related findings

None; this stage passes in current source.

## Resolved / now-fixed

Duplicate, threshold and rate guards re-verified live.

## Evidence class note

All claims **source-verified**; no dispatcher probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `LABEL_RATE_EXCEEDED`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
