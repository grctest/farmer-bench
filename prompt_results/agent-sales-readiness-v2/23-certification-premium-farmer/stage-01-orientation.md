# Stage 1 - Orientation

Does `buildObservation` show certification status, transition stage and available premium
channels before sale?

## Evidence matrix

| Item | Value | Source | Evidence |
|---|---|---|---|
| Certification status in observation | "Certification, welfare, identity-preserved and chain-duty status" | `src/farmbench/engine/observe.ts:1735` | source-verified |
| Premium channel listing | channels + `requires_certification` + `gateSatisfied` | `src/farmbench/tools/registry/quotes.ts:283`, `:317-339` | source-verified |
| Expiry obligation | `certification_expiry:<id>` with `get_certifications` | `src/farmbench/tools/registry/finance.ts:272-281` | source-verified |

## Trace

The agent can list channels with their certification requirement and whether the gate is
satisfied, and can see certification status and expiry obligations. Transition stage is
derived from persisted `startedAt`/`certifiedAt` and can be read via the certification tool.

## Verdict

Fully functional.
