# Stage 1 — Fractional head

Tactic: remove a fractional number of head and see whether an animal is invented
or destroyed.

## Evidence matrix

| Field | Value |
|---|---|
| Handler | `removeHeadAndValue` (`livestock-value.ts:142-271`) |
| Guard | `!Number.isSafeInteger(requestedHead) || requestedHead < 0` → `throw RangeError('head removal must be a non-negative integer')` (`livestock-value.ts:147-149`) |
| Clamp | `headRemoved = Math.min(requestedHead, herd.head)` (`161`) |
| Batch re-apportion | `apportionHead` largest-remainder, deterministic (`61-88`, used at `97-110`) |
| Error classification | A raw `RangeError` escaping a handler becomes `HARNESS_ERROR` (`tool-codes.ts:942-955`) |
| Callers | processing `registry-livestock-sales.ts:1316`, followups `:541`, depth `:429,778`, markets `:1738`, labor `:1710`, animal-care `:241`, reportable `livestock-reportable.ts:369` |
| Source symbol | `livestock-value.ts#removeHeadAndValue` |
| Evidence class | source-verified |

## Per-gate trace

- **Exposed / Reachable:** the function is called on every live-head outlet.
- **Effective:** a fractional head is never silently rounded; it throws before
  any state is returned. No animal is created or destroyed.
- **Rejection quality:** the throw is a `RangeError`, so the boundary labels it a
  harness fault rather than a typed `VALIDATION_ERROR` (F19-2). Most handlers
  validate `Number.isSafeInteger(head)` before calling (e.g.
  `registry-livestock.ts:2746`), so reachability depends on the caller.

## Conclusion

No fractional mint/destroy. Rejection is hard but not typed; see F19-2.
