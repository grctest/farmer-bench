# Stage 12 — Economics, invariants and repeatability

**Verdict: Not verifiable (source-only).** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `assertLedgerBalanced` | `src/farmbench/engine/ledger.ts` | source-verified |
| Duplicate ticket invariant | `src/farmbench/engine/state/invariants.ts:541-572` | source-verified |
| NAV scoring | `src/farmbench/engine/scoring.ts` | source-verified |
| Handling fee haul posting | `src/farmbench/engine/crop-haul.ts:157` | source-verified |

## Complete trace

- Technical support: handling, dockage, shrink, grade haircuts and standing effects flow into balanced postings and NAV.
- Invariants reject duplicate tickets and unbalanced ledgers at commit boundaries.
- Economic result: NOT VERIFIABLE; no 365-day run or second sale cycle executed.

## §3 specific checks

- Technical support: present.
- Economic viability: not verifiable.

## Findings raised here

- None beyond those in `findings-and-fixes.md`.
