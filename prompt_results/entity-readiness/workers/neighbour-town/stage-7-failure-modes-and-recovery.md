# Stage 7 — Failure modes and recovery

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Missing neighbour rejected | `src/farmbench/tools/registry/community.ts:731-733` | source-verified |
| Standing clamped | `src/farmbench/engine/community.ts:635-642` | source-verified |
| Town cash trade not gated | `community.ts:726-756`; `TO-01` | source-verified |
| Kind gate missing generally | `NB-01` | source-verified |

## Complete trace

- Unknown id and out-of-range standing fail safely; complaint/donation rejection codes non-destructive.
- No town-id trade/setback gate means a caller can price a cash sale to the town (NB-01/TO-01).
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Named failures specific/non-destructive/recoverable — mostly; town gate — TO-01.

## Findings raised here

- NB-01 (Medium), TO-01 (Medium).
