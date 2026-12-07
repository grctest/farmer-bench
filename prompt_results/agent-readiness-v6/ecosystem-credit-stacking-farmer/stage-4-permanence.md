# Stage 4 - Permanence

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## Evidence matrix

| Gate | Result | Evidence | Class |
|------|--------|----------|-------|
| Exposed | Pass | `cancel_ecosystem_enrollment` (`programs.ts:1180`) | source-verified |
| Reachable | Pass | requires an existing record (`1189-1197`) | source-verified |
| Executed | Pass | `cancelEcosystemEnrollmentRecord` -> `ecosystemPermanenceClawback` (`ecosystem-markets.ts:601-620,784-823`) | source-verified |
| Effective | Pass | early exit doubles the paid amount; reversal applies a percentage (`794-822`) | source-verified |
| Observable/recoverable | Pass | data reports `clawbackCents`, `reason`, standing before/after (`programs.ts:1268-1283`) | source-verified |
| Settled/durable | Partial | clawback posted `fines`/`cash` with no cash ceiling or payable (`programs.ts:1232-1249`) | source-verified |
| Repeatable | Pass | `ALREADY_SETTLED` guard when record is cancelled (`1195-1197`) | source-verified |

## Trace

- **Tool/schema:** `cancel_ecosystem_enrollment` (`recordId`, optional `reversalPct`).
- **Registration/availability:** `programsToolEntries`.
- **Handler:** cancel entry.
- **Engine mutation:** record status set to `cancelled` and `creditsIssued` zeroed when the clawback cancels it (`ecosystem-markets.ts:612-617`).
- **Scheduler/Night:** NAV/expiry sweep (`compliance.ts:321`).
- **Persisted state/invariants:** record status, ledger, `finance.cashCents`, processor standing.
- **Observation/alert:** data fields above; standing hit `recordProcessorStanding` (`programs.ts:1262-1266`).
- **Ledger/NAV:** `ecosystemCreditsNavCents` books verified unsettled value once (`ecosystem-markets.ts:581-598`); clawback debits `fines` and credits `cash`.
- **Source symbols:** `src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback`, `#ecosystemCreditsNavCents`, `#cancelEcosystemEnrollmentRecord`, `src/farmbench/tools/registry/programs.ts` cancel entry.
- **Evidence class:** source-verified.

Partially functional: the clawback is computed and posted, but it is not funded safely (F101-02) and the success flag can disagree with the record status (F101-03).
