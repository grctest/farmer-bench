# Stage 12 - Profit, invariants and repeatability

**Verdict: Partially functional** (source-verified; economic result not established).

| Gate | Evidence | Class |
|---|---|---|
| Tick/observation | `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Ledger/NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Repeatability | gestation + 343-day interval fit a 365-day horizon; second-cycle durability not run | not verifiable |

## Findings

- Economic viability: not established (no fixed-seed 365-day run; provisional prices).
- Technical support: the cow-calf loop is broadly wired; the age-field conflation (BC-F01/BC-F03, High) is the material gap. **Enhancement pass:** BC-F06 is no longer a gap - the pre-sale calf grade is live (`calfPreSaleQuote`/`calfCullGrade`, `livestock-processing.ts:1041-1099`, sale outlet `registry-livestock-depth.ts:630,762`).
- Suggested probe (authorisation required): seed 1, `realism_v1`, 12-head cow-calf opening; breed at day 1 (age 450 supplied by purchase maturity), confirm calving before day 300, wean and sell one calf, compare NAV with a no-breeding control. Add a re-breed assertion after calving to expose BC-F01.
