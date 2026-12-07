# Stage 6 - Leak check

Does any tool, alert or notice expose the raw hidden draw?

**Verdict: Partially functional - no raw draw, but monotone derivations leak.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes | tool payloads |
| Reachable | yes | `get_wildlife_status`, `install_wildlife_control` |
| Executed | yes | when observations are stale |
| Effective | **leaks** | hidden pressure feeds returned economics |
| Observable | yes | `fieldDamageFactor`, `netBenefitCentsPerAcre`, `economicPayback` |
| Settled/durable | not persisted as raw | derived each call |
| Repeatable | yes | deterministic |

## Trace

- `get_wildlife_status`: `decisionValues = observation?.values ?? wildlifePressure(seed, clock, field)` when the seam is active (`src/farmbench/tools/registry/wildlife.ts:184-188`); recommendations use it (`:211-229`); `fieldDamageFactor: wildlifeFieldFactor(...)` (`:199`).
- `installWildlifeControl`: `observations = fresh?.values ?? wildlifePressure(...)` (`src/farmbench/engine/wildlife.ts:672-683`); the returned `netBenefitCentsPerAcre` / `economicPayback` derive from it, and a refusal (`BELOW_ECONOMIC_THRESHOLD`) reveals that hidden pressure is below threshold (`:684-686`).
- Alerts use fresh observations only (`wildlife.ts:808-858`), so alerts do not leak.
- Docs: `lat.md/precision-agronomy.md:73`, `:79`.
- Evidence class: source-verified.

## What is broken

An agent with a stale (>30 day) sighting can read hidden-pressure-derived payback, or probe installs to infer hidden pressure. See HP-1 and HP-2.
