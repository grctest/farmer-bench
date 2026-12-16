# Stage 6 - Trajectory

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - resistance read on field status; projector is an engine helper |
| Reachable | Pass |
| Executed | Pass (source) - live resistance rebuilt from completed orders |
| Effective | Pass (source) - same-mode streak, under-dose and tank-mix increments |
| Observable/recoverable | Pass - advisory reason when metadata is absent |
| Settled/durable | Pass (source) |
| Repeatable/economical | **Partial** - multi-season projection has no live caller (`F40-02`) |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Live resistance rebuild | `src/farmbench/engine/agronomy.ts#fieldMoaResistance` | SV |
| Same-mode trip after two uses | `src/farmbench/engine/application-constraints.ts#RESISTANCE_SAME_MODE_TRIP`, `#resistanceFactorAfterSpray` | SV |
| Projector exists but is not called in production | `src/farmbench/engine/pests.ts#projectResistanceTrajectory` (grep: definition only) | SV |
| Prior-year advisory states its reason | `src/farmbench/engine/agronomy.ts#priorYearResistanceAdvisory` | SV |

## Trace

- Tool: `spray_field`; read via `get_field_status`.
- Availability: as stage 4.
- Mutation: spray history.
- Night: resistance rebuild.
- Persisted state: field sprayResistance 0..1.
- Observation: resistance alert.
- Ledger/NAV: none directly.
- Rejection/recovery: resistance gate blocks a further same-mode pass.

## Notes

`F40-02`: the projection is a useful planning read but is not wired to any tool, so the agent only sees current-year truth.
