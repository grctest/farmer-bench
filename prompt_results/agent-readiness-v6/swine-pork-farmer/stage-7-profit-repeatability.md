# Stage 7 - Profit and repeatability

Verdict: **Technically supported**; **economic result not established**.

Goal: settle all costs once, include every asset/liability in NAV, repeat a grow-out cycle, and test rejection/rollback through day 365.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Feed/housing/health cost settlement | ledger postings from the herd and Night paths (`src/farmbench/engine/ledger.ts#postLedgerEntry`), balanced entries only | source-verified |
| Processing/sale once | `processorSlotLedgerKey`, finished-good sale gate, sale once keys | source-verified |
| NAV | `scoreFarmRun`/`computeDetailedNav` (`src/farmbench/engine/scoring.ts`) with herd, inventory, structures, receivables and liabilities buckets, both holding and forced bases | source-verified |
| Invariants | `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts`) and `assertLivestock` (`invariants-livestock.ts`) at every Night close | source-verified |
| Year boundary | state hashes and snapshots persist; day-365 rollover handled by the clock | source-verified |
| Second cycle | a second grow-out is structurally possible (herd ids high-water, annual gates) | source-verified |
| Margin | requires a fixed-seed 365-day run - not produced in this audit | not established |

## Gate results

- Exposed/reachable/executed/effective/observable/settled: pass on the source trace.
- Repeatable: pass structurally.
- Economical: **not established**. Neither generic reference profitability nor one seed can establish persona profitability; the committed reference artifact shows all three published seeds unprofitable (`docs/reference/scripted-year-baseline.json`, committed-artifact).

No findings at this stage.
