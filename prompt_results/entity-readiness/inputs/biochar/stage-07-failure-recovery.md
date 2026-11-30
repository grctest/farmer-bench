# Stage 7 — Failure modes and recovery (`biochar`)

Rejections are specific and non-destructive and repeats are idempotent; out-of-window, wrong-crop and caller-forged-rate cases have no dedicated gate because the handler has no such inputs.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Unknown field/product | `UNKNOWN_FIELD`, `UNKNOWN_PRODUCT` (:150,152) | source-verified | present |
| Record cap | `RECORD_CAP_EXCEEDED` (:154-156) | source-verified | present |
| Insufficient cash | `INSUFFICIENT_FUNDS`, unchanged state (:186-188) | source-verified | present |
| Duplicate | idempotent `ok:true, costCents:0` (:160-169) | source-verified | present |
| Out-of-window/wrong crop/forged rate | no branch | source-verified | gap (F-03) |

## Complete trace

- **Public tool/action:** `apply_soil_amendment`; rejections return an unchanged state and a specific code.
- **Registration/availability:** dispatcher validates/normalizes args; no caller price or quantity is admitted.
- **Handler:** all checks precede the ledger posting, so failed calls post nothing.
- **Engine mutation:** success only; stacking is a priced success.
- **Scheduler/Night caller:** n/a for failures.
- **Persisted state/invariants:** unchanged state on failure.
- **Observation/alert:** error codes are actionable (earn cash, choose a field, wait for expiry).
- **Ledger/NAV:** no posting on rejection or duplicate.

## Related findings

F-03 (missing window/crop/rate gates).

## Resolved / now-fixed

None.

## Evidence class note

All claims **source-verified**; no dispatcher probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `agronomy.ts`, `crop-operations.ts`, `fertilizer.ts`. Open finding(s) carried here: `F-03`. No runtime provider or full suite was run.
