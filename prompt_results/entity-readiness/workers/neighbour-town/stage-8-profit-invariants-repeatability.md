# Stage 8 — Profit, invariants and repeatability

**Verdict: Not verifiable (source-only).** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `scoreFarmRun` prices neighbour standing | `src/farmbench/engine/scoring.ts:399-422` | source-verified |
| `assertStateInvariants` | `src/farmbench/engine/state/invariants.ts` | source-verified |
| `runTick` validates each phase | `src/farmbench/engine/tick.ts:80-105` | source-verified |
| `postLedgerEntry` balanced | `src/farmbench/engine/ledger.ts` | source-verified |

## Complete trace

- Neighbour standing and interaction consequences post through balanced ledgers and are validated by invariants at commit boundaries.
- Economic result: NOT VERIFIABLE; no fixed-seed 365-day season, no second-season replay, no per-entity profit claim.
- Neither seed 1 nor the scripted reference establishes this entity's economic contribution.

## §3 specific checks

- Technical support: present in source.
- Economic viability: not verifiable.

## Findings raised here

- None beyond those in `findings-and-fixes.md`.
