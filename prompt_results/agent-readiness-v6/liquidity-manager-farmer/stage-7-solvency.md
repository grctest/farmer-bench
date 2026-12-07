# Stage 7 — Solvency

Whether disciplined borrowing/repayment stays solvent and profitable for 365
days without harness faults or forced terminal failure.

## Evidence matrix

| Gate | Result | Evidence class | Symbol / file:line |
| --- | --- | --- | --- |
| Survives a year | Not verified | — | no fixed-seed run |
| Both NAV bases | Pass (read) | source-verified | `computeNav` `src/farmbench/engine/scoring.ts`; `get_nav_breakdown` `observability.ts:1409` |
| Liabilities included | Pass | source-verified | term loans/operating line/debt in NAV |
| Bankruptcy classification | Pass (mechanism) | source-verified | `bankruptcyReason` `src/farmbench/engine/scoring.ts` |
| Invariants | Pass (mechanism) | source-verified | `assertStateInvariants` `src/farmbench/engine/state/invariants.ts` |
| Second tight-window cycle | Not verified | — | no probe |
| Persona profit | Not verified | — | no probe |

## Separation

- Technical: the treasury toolset is live and bounded; projection is
  payables-only and what-if reads are inconsistent.
- Economic: **not established**. Seed 42 alone would not prove it.

Stage verdict: **not verifiable** at runtime; technical support is
**partially functional**.
