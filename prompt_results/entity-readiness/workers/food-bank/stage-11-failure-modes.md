# Stage 11 — Failure modes

**Verdict: Partially functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `DUPLICATE_DONATION` | `src/farmbench/tools/registry/community.ts:198-207` | source-verified |
| `INTAKE_CAPACITY_EXCEEDED` | `src/farmbench/tools/registry/community.ts:1254-1265` | source-verified |
| NAV neutralisation | `src/farmbench/engine/scoring.ts:399-422` | source-verified |

## Complete trace

- Cash mint from donation: no revenue path in product branch; cash gift is an expense.
- Double-sale/donation: both consume the same lot; replay id prevents double standing.
- Unsafe lot: refused before mutation. Capacity: enforced for product, bypassed for cash (FB-02).

## §3 specific checks

- Named guards exist except cash capacity and the cross-tool kind boundary.

## Findings raised here

- FB-01 (High)
- FB-02 (Medium)
