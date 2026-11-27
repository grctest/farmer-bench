# Stage 12 — Economics, invariants and repeatability

**Verdict: Not verifiable (source-only).** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `postLedgerEntry`/`assertLedgerBalanced` | `src/farmbench/engine/ledger.ts` | source-verified |
| Co-op equity invariant | `src/farmbench/engine/state/invariants.ts:184-226` | source-verified |
| NAV buckets | `src/farmbench/engine/scoring.ts:587,619,671,693` | source-verified |

## Complete trace

- Technical support: equity, calls, patronage and premiums post through balanced ledgers and enter NAV with a published haircut.
- Invariants: equity equals ledger balance, patronage at most once/year, patronized <= delivered.
- Economic result: NOT VERIFIABLE; no 365-day run or second-season replay performed.

## §3 specific checks

- Technical support: present in source.
- Economic viability: not verifiable.

## Findings raised here

- None beyond those in `findings-and-fixes.md`.
