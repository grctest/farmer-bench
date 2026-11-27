# Stage 10 — Failure modes and recovery

Verdict: **Not functional** for flower zones. Zone guards (count bounds, maturity, PHI, trafficability) are live for known crops; no flower-specific guard (wrong crop, cut counter out of 1–4, bushel fallback, duplicate lot id) can be forced.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No flower zone tool or code |
| Reachable | Fail | No flower zone state |
| Executed | Fail | No flower zone handler |
| Effective | Fail | No guard consequence |
| Observable and recoverable | Fail | No enabling tool |
| Settled and durable | Fail | No invariant exercised for flowers |
| Repeatable and economical | Fail | No retry |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Zone count bounds are live | `src/farmbench/engine/field-zones.ts#FIELD_ZONES_MIN:27`, `#FIELD_ZONES_MAX:30`, `#assertFieldZones:68` | 1–6 validation | source-verified |
| Maturity/PHI/failed guards are live | `src/farmbench/engine/crop-zones.ts#harvestZone:822` | `ZONE_NOT_MATURE`, `ZONE_PHI_BLOCKED`, `ZONE_FAILED` for known crops | source-verified |
| Tool codes are central | `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` | No flower-zone codes | source-verified |
| Invariants are live | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102` | Holds trivially for absent flower zones | source-verified |
| Design intent requires specific guards | `lat.md/invariants.md:11`, `lat.md/spatial-realism.md:9` | Generic bounds documented | committed-artifact |

## Full trace

1. **Public tool/action + schema.** No flower zone tool.
2. **Registration / availability.** Generic registry only.
3. **Handler.** No flower zone handler.
4. **Engine mutation.** No half-applied flower cut possible.
5. **Scheduler / Night caller.** No flower zone work order.
6. **Persisted state + invariants.** No flower zone state to corrupt.
7. **Observation / alert.** No enabling tool.
8. **Ledger / NAV settlement.** No money moves.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc rows **committed-artifact**.

## Findings

FZONE-01 through FZONE-11 apply. Each fix needs a specific non-destructive code with an `enablingTool` and a regression pair. See `findings-and-fixes.md`.
