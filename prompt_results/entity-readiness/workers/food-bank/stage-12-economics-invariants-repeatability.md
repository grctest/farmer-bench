# Stage 12 — Economics, invariants and repeatability

**Verdict: Not verifiable (source-only).** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `postLedgerEntry`/`assertLedgerBalanced` | `src/farmbench/engine/ledger.ts` | source-verified |
| `assertFoodBankIntake` | `src/farmbench/engine/state/invariants-community.ts` | source-verified |
| `scoreFarmRun` | `src/farmbench/engine/scoring.ts` | source-verified |

## Complete trace

- Product donations are non-cash transfers with durable receipts, NAV-neutral standing, and invariants capping receipts at the published cap.
- Economic result: NOT VERIFIABLE; no 365-day run, no second donation cycle, no forgone-revenue claim for any seed.

## §3 specific checks

- Technical support: present in source.
- Economic viability: not verifiable.

## Findings raised here

- None beyond those in `findings-and-fixes.md`.
