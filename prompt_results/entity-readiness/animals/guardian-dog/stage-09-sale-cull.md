# Stage 9 - Sell, cull and price by grade: not applicable

**Verdict: Partially functional (not fully verified)** (source-verified in part; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| No graded sale | no product/grade maps the dog (stage 8) | source-verified |
| Buy-side cap code | `WORKING_DOG_LIMIT_EXCEEDED` is specific and non-destructive | source-verified |
| Removal/disposal | the herd removal/death path is generic (any species with head 0 is removed from working counts); a dedicated "transfer/sell dog" rejection code was not traced this session | not verified |

## Findings

- GD-F02 (Low): I could not verify the exact rejection code for a sale attempt on a guardian dog (the cull/sale module repeatedly raised filesystem I/O errors). The product mapping proves no graded sale can settle; whether the rejection is specific vs a generic `NOT_FOUND` is unverified.
- No money-mint path was found.
