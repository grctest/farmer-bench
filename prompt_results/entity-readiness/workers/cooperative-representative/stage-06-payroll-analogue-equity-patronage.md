# Stage 6 — Equity, patronage and settlement

**Verdict: Fully functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `PATRONAGE_CASH_PCT=0.5`, 5c/bu | `src/farmbench/engine/coop.ts:14,23` | source-verified |
| `patronageSplitCents` cash/equity | `src/farmbench/engine/coop.ts:70-86` | source-verified |
| Delivery posts both legs | `src/farmbench/tools/registry/community.ts:593-634` | source-verified |
| NAV haircut and once-year invariant | `src/farmbench/engine/coop.ts:145-161; src/farmbench/engine/state/invariants.ts:213-226` | source-verified |

## Complete trace

- Cash patronage debits cash/credits coop_patronage; equity patronage debits coop_equity/credits coop_patronage; sale cash posts via `sellSpotLot`.
- `coop.equityCents`, `cashPatronageCents`, `deliveredBushels`, `patronizedBushels` advance only on conforming bushels.
- Invariant requires ledger `coop_equity` balance to equal persisted equity and caps patronage once/year.

## §3 specific checks

- Equity cannot be minted twice; patronage matches conforming delivered volume at 5c/bu with a 50% cash split.
- NAV carries equity at the published 15% haircut.

## Findings raised here

- None beyond those in `findings-and-fixes.md`.
