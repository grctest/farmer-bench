# Stage 13 — Profit, invariants and repeatability (barley)

**Stage question:** Can a fixed-seed 365-day barley year be reconciled through seed, N, lime, protection, fuel, drying, freight and insurance into a graded sale, and does a second season preserve rotation/Fusarium memory, stubble/straw residue and the mulch bonus while guard paths fail safely?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | ✔ | source-verified | Component tools exist. |
| Reachable | ? | not re-probed | Requires a run. |
| Executed | ? | not re-probed | Requires a run. |
| Effective | ? | not re-probed | Requires a run. |
| Observable & recoverable | ? | not re-probed | Requires a run. |
| Settled & durable | ◐ | source-verified | Ledger/NAV/invariants exist; year boundary not probed. |
| Repeatable & economical | ? | not re-probed | No fixed-seed run authorised. |

## Trace

`runTick` (`tick.ts`) → crop/harvest/storage/market systems → `postLedgerEntry` (`ledger.ts`) → `scoreFarmRun` (`scoring.ts`) → `assertStateInvariants` (`state/invariants.ts`) → NAV (`state/nav.ts`).

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Tick orchestration | `src/farmbench/engine/tick.ts#runTick` | source-verified | Present |
| Ledger posting | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Present |
| Scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | Present |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Present |
| Rotation/Fusarium memory | `src/farmbench/engine/field-history.ts`, `crop-quality.ts#rotationPathogenPressure` | source-verified | Present |
| Stubble/straw residue | `barley.json` flags + `crop-completion-harvest.ts:1518` | source-verified | Present |

## Source-verified specifics

- The catalog's 95 bu/ac × 450¢/bu ≈ $427/ac is a stale illustration embedded in the catalog, not realised revenue. Realised revenue is reduced by the 0.8× fallback, feed discount, moisture dock and storage loss.

## Gaps

- **Not verifiable** in this audit: no fixed-seed run, no second season, no guard-path execution. Profitability and terminal-state reachability are unestablished.
- Whether the year boundary preserves barley Fusarium/rotation memory is source-plausible but **not re-probed**.
