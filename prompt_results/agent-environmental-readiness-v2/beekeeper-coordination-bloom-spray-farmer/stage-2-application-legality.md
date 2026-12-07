# Stage 2 — Application legality

Does the tool actually block or warn on spraying a blooming crop beside hives?

Verdict: **Functional.** Evidence class: source-verified.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Tool/schema | Exposed | `spray_field` (and work-order booking). |
| Registration/availability | Reachable | `src/farmbench/tools/registry/field-work.ts` spray entries. |
| Handler | Live | `assertApplicationConstraints` / label gate. |
| Engine mutation | Live | `pollinatorAllowed` gates `src/farmbench/engine/application-constraints.ts:618`, `:1550`. |
| Scheduler/Night caller | Live | Spray work-order completion. |
| Persisted state/invariants | Live | Work-order effect data. |
| Observation/alert | Live | `POLLINATOR` rejection reason (`:1550`); adjacency label (`work-order-label-checks.ts:215-240`). |
| Ledger/NAV | Live | Refused spray posts no cost. |

## Per-stage trace

- `pollinatorAllowed(label, { bloomActive, coloniesForaging })` (`src/farmbench/engine/application-constraints.ts:448-456`) returns false only when the label is `bloomRestricted` and both `bloomActive` and `coloniesForaging` are true.
- `bloomActive` comes from the stand stage (`work-order-label-checks.ts:174`, `:485`) and `coloniesForaging` from live apiary presence plus flowering (`:175`, `:486`).
- The gate is applied in the shared application-constraints path (`:618`) and in the pre-flight reason list (`:1550`).

## Notes

- The block is real for bloom-restricted labels. A non-bloom-restricted label is allowed by design.
