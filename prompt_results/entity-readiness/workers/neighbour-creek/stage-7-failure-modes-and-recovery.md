# Stage 7 — Failure modes and recovery

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Missing neighbour rejected | `src/farmbench/tools/registry/community.ts:731-733` | source-verified |
| Standing clamped | `src/farmbench/engine/community.ts:635-642` | source-verified |
| Water setback not enforced by id | `CR-01` (`work-order-planning.ts:453-458`) | source-verified |
| Kind gate missing | `community.ts:726-756` | source-verified |

## Complete trace

- Unknown id and out-of-range standing fail safely; complaint rejection codes non-destructive.
- No id-resolved setback gate means a caller can plan a spray inside the creek buffer without `WATER_SETBACK_VIOLATION` (CR-01).
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Named failures specific/non-destructive/recoverable — mostly; setback — CR-01.

## Findings raised here

- CR-01 (Medium), NB-01 (Medium).
