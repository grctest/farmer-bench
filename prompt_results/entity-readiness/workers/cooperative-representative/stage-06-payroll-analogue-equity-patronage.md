# Stage 6 — Payroll analogue: equity, patronage and settlement

**Verdict: Mostly functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `PATRONAGE_CASH_PCT=50%`, 5¢/bu | `src/farmbench/engine/coop.ts:14,23` | source-verified |
| `coopEquityValueCents` 15% haircut | `src/farmbench/engine/coop.ts:17,131-161` | source-verified |
| Patronage posted via `postLedgerEntry` | `src/farmbench/tools/registry/community.ts:593-634` | source-verified |
| Equity in NAV / invariant | `src/farmbench/engine/coop.ts#coopEquityFromState`; `lat.md/community-welfare.md:31` | source-verified |
| Patronage once per year | `lat.md/community-welfare.md:31` | source-verified |

## Complete trace

- `deliver_to_coop` splits conforming-bushel patronage into cash/equity (`patronageSplitCents`) and posts two balanced ledger entries; equity increments persisted `coop.equityCents` (`:660-669`).
- `coopEquityFromState` provides haircut-valued holdings for NAV/observation.
- Invariants require `coop_equity` ledger to match persisted equity (`lat.md/community-welfare.md:31`).
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Equity valued into NAV — yes. Patronage at published pct — yes. No double-mint — replay/dedup paths present.

## Findings raised here

- None beyond `findings-and-fixes.md`.
