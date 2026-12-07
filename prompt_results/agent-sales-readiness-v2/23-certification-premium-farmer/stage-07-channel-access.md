# Stage 7 - Channel access

Confirm decertification closes premium channels, not merely relabels them.

## Evidence matrix

| Item | Value | Source | Evidence |
|---|---|---|---|
| Channel eligibility | direct channel requires active certification | `src/farmbench/tools/registry/logistics.ts:392-416` | source-verified |
| Channel quote gate | `gateSatisfied` from stored application status | `src/farmbench/tools/registry/quotes.ts:317-339` | source-verified |
| Sale premium | `resolveCertificationSale` excludes suspended | `src/farmbench/engine/certifications.ts:206-215`, `:986-1002` | source-verified |

## Trace

A channel that declares `requires_certification` is refused unless an active certification of
that id exists, and the premium resolver drops suspended/expired claims. Decertification
therefore removes access, not just the label. The quote gate reads the stored `status` label
rather than the effective status (F23-1).

## Verdict

Fully functional.
