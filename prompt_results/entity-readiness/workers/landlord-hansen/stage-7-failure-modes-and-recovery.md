# Stage 7 — Failure modes and recovery

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Zero-cash breach no-op | `src/farmbench/engine/lease-engine.ts:1311-1315` | source-verified |
| Duplicate lease rejected | `src/farmbench/engine/state/invariants.ts:1147-1163` | source-verified |
| Expired negotiation no reopen | `engine/negotiation.ts:380-385`; `advanced-systems.ts:441-527` | source-verified |
| Missing named key premise false | `landlords.json:4-8` | source-verified |

## Complete trace

- Named failure modes are representable; guards fail safely for cash/lease duplicates, but a zero-cash conservation breach is a silent no-op (LH-02) and an expired negotiation cannot be reopened (LD-04 analogue).
- Generic trade has no kind gate (NB-01).
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Named failures real/consequential — mostly. Guard paths safe — except LH-02; recovery actionable — via public lease/negotiation tools.

## Findings raised here

- LH-02 (Medium), NB-01 (Medium).
