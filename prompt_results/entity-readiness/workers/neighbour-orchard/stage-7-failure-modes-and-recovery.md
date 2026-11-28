# Stage 7 — Failure modes and recovery

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Missing neighbour id rejected | `src/farmbench/tools/registry/community.ts:731-733` | source-verified |
| Out-of-range standing clamped | `src/farmbench/engine/community.ts:635-642` | source-verified |
| Low-standing trade still priced | `src/farmbench/tools/registry/community.ts:750-756` | source-verified |
| Caller band cannot be injected | `ignoredArgs` patterns, `community.ts:423-428` | source-verified |
| Generic kind gate missing | `community.ts:726-756` | source-verified |

## Complete trace

- Unknown neighbour → `UNKNOWN_NEIGHBOUR`; standing clamped; rejection codes non-destructive in donation/complaint paths.
- `trade_with_neighbour` has no kind gate, so a caller can still trade with non-commercial neighbours (NB-01); recovery is via public tools only where a gate exists.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Named failures specific/non-destructive/recoverable — mostly; kind gate missing — NB-01.

## Findings raised here

- NB-01 (Medium), NB-02 (Low).
