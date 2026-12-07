# Stage 4 — Diversity

Determine whether `rotationDiversityIndex` has a live caller and whether
diversity changes quality/yield or only a readout.

## Evidence matrix

| Gate | Evidence |
| --- | --- |
| Exposed | No public tool reads the diversity index directly. |
| Reachable | `rotationDiversityIndex` (field-history.ts:202) is exported. |
| Executed | Its only in-repo caller is `rotationDiversityAdvisory` (field-history.ts:223). |
| Effective | `rotationDiversityAdvisory` itself has **no caller** (grep returns only its definition). Diversity therefore changes no quality, yield or price. |
| Observable/recoverable | None surfaced to the agent. |
| Settled/durable | N/A. |
| Repeatable/economical | N/A. |

## Per-stage trace

- **Tool/schema:** none.
- **Handler:** none.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** N/A.
- **Observation/alert:** none.
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/engine/field-history.ts#rotationDiversityIndex`,
  `#rotationDiversityAdvisory`.
- **Evidence class:** source-verified.

## Notes

Diversity is a **pure readout** with no live consumer. The only reference is a
label string in `runner/lifecycle-drivers-environmental.ts:1746`. Multi-field
diversity still matters indirectly because repeated same-crop seasons raise
`rotationPathogenPressure`/`rotationWeedPressure` (Stage 5), but the explicit
diversity index does not feed any settlement path. Finding R-07.
