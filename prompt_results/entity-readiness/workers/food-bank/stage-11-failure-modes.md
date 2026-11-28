# Stage 11 — Failure modes

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Cash mint from donation | not present inside `donate` (`community.ts:1195-1369`) | source-verified |
| Double-sale via generic trade | possible (`community.ts:726-756`) | source-verified |
| Unsafe/untraceable lot accepted | blocked (`community.ts:1266-1279`) | source-verified |
| Replayed standing gain | blocked by transfer id (`community.ts:198-207,253-259`) | source-verified |
| Capacity breach via cash | possible (`community.ts:1319-1366`) | source-verified |

## Complete trace

- Duplicate donation returns `DUPLICATE_DONATION`; phase/kind failures return specific codes; no cash is minted inside `donate`; no standing reset.
- Two named failures remain: cash-sale boundary (FB-01) and cash capacity bypass (FB-02).
- Guard paths otherwise fail safely and recovery is through `donate`/`end_day`.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Named failures real/consequential — yes. Guard paths safe — except FB-01/FB-02. Recovery actionable — yes.

## Findings raised here

- FB-01 (High), FB-02 (Medium), FB-03 (Low).
