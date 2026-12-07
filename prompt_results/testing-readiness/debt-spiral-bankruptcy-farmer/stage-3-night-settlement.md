# Stage 3: Night settlement ordering

## Evidence matrix

| Check | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Fixed subsystem order | `finance-system.ts#createFinanceSystem` (142-207) | source-verified | Guarded |
| Lending tail | `lending-night.ts#interestAccrualNight` (71), `#settlementSweepsNight` (119), `#covenantsNight` (162) | source-verified | Guarded |
| Counters see complete Night | `finance-system.ts:202-205`; `finance-night.md:49` | source-verified | Guarded |
| Once-only postings | application markers in `checkLenderCovenants` (1000-1050); `postCappedLiabilityOnce` | source-verified | Guarded |

## Per-stage trace

- **Tool/schema**: no direct tool; Night is driven by `end_phase`/`advance_one_day`.
- **Registration/availability**: the finance system runs only when `clock.phase === 'night'` (`finance-system.ts:152`).
- **Handler**: each subsystem is a no-op unless its state seam is present.
- **Engine mutation**: interest → sweeps → covenants → overdraft → waste; the covenant pass is last so it sees inventory carry and strip-trial settlement.
- **Scheduler/Night caller**: `runTick` via `endPhase`.
- **Persisted state/invariants**: the composer order is ledger-posting order and therefore hash order (`finance-system.ts:6-8`).
- **Observation/alert**: notices from each subsystem.
- **Ledger/NAV**: balanced postings per subsystem.
- **Source symbol file:line**: `src/farmbench/engine/finance-system.ts:142-207`.
- **Evidence class**: source-verified.

No double-post was found in source: covenant fees and penalties are keyed by year/covenant markers, and term/interest accrual is a single pass per Night. Runtime not re-probed.
