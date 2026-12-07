# Stage 13 — Profit, invariants and repeatability (oats)

**Stage question:** Can a fixed-seed 365-day oats year be reconciled through seed, N, lime, protection, fuel, drying, freight and insurance into a graded sale, and does a second season preserve rotation/stubble state while guard paths fail safely?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | ✔ | source-verified | All component tools exist. |
| Reachable | ? | not re-probed | Requires a run. |
| Executed | ? | not re-probed | Requires a run. |
| Effective | ? | not re-probed | Requires a run. |
| Observable & recoverable | ? | not re-probed | Requires a run. |
| Settled & durable | ◐ | source-verified | Ledger/NAV/invariants functions exist; year-boundary behaviour not probed. |
| Repeatable & economical | ? | not re-probed | No fixed-seed 365-day run was authorised. |

## Trace

`runTick` (`tick.ts`) → crop/harvest/storage/market systems → `postLedgerEntry` (`ledger.ts`) → `scoreFarmRun` (`scoring.ts`) → `assertStateInvariants` (`state/invariants.ts`) → NAV (`state/nav.ts`).

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Tick orchestration | `src/farmbench/engine/tick.ts#runTick` | source-verified | Present |
| Ledger posting | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Present |
| Scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | Present |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Present |
| NAV | `src/farmbench/engine/state/nav.ts` | source-verified | Present |
| Rotation memory | `src/farmbench/engine/field-history.ts`, `crop-quality.ts#rotationPathogenPressure` | source-verified | Present |
| Stubble/residue | `oats.json` flags + `crop-completion-harvest.ts` straw recovery | source-verified | Present |

## Source-verified specifics

- The catalog reference (90 bu/ac × 400¢/bu ≈ $360/ac gross) is an illustration embedded in the catalog, not realised revenue; the actual figure depends on grade, moisture, storage and the 0.8× contract fallback.
- Oats' 32 lb/bu basis means a bushel is 32 lb; any code that converts a pound quantity with a 56/60 default would be wrong. The seed path (`seed-populations.ts`) and grade path (`crop-quality.ts`) both use 32.

## Gaps

- **Not verifiable** in this audit: no fixed-seed run, no second season, no guard-path execution. A source-only audit can establish that the components exist but cannot establish profitability or terminal-state reachability.
- Whether the year boundary preserves oats rotation memory/stubble state is source-plausible (`field-history.ts`) but **not re-probed**.
