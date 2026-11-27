# Stage 9 — Label, PHI, REI, plant-back and buffer gates

**Stage verdict: Partially functional.** Label/PHI/REI/plant-back/buffer gates are enforced in the spray ticket and work-order activation paths, with specific codes, but are not all consolidated in `buildObservation`.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | label tools |
| Reachable | PASS | inputs |
| Executed | PASS | activation |
| Effective | PASS | real gates |
| Observable and recoverable | PARTIAL | observation partial |
| Settled and durable | PASS | persist |
| Repeatable and economical | PASS | repeatable |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `work-order-label-checks.ts` / `spray-ticket-terms.ts` | `tools/work-order-label-checks.ts; engine/spray-ticket-terms.ts` | source-verified |
| `label` PHI/REI/plantback setters | `tools/registry/operations.ts` | source-verified |

## Full trace

- **Public tool + schema.** `set_label_phi_rei` and spray activation tools. _[source-verified]_
- **Handler.** Violations reject before application. _[source-verified]_

## Consequence

Gates consumed at execution; observation consolidation partial.
