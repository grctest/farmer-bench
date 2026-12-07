# Stage 5 - Settlement

**Verdict: Fully functional** for the cash loss; alarms settle nothing.

## Evidence matrix

| Item | Evidence |
| --- | --- |
| Loss trigger | Night theft event matching the tick - `src/farmbench/engine/finance/transfers-night.ts:160-180` (source-verified) |
| Loss amount | Severity 2,500 / 10,000 / 25,000c times deterrence - `transfers-night.ts:172-180` (source-verified) |
| Single post | `applyEffects` posts `losses` debit / `cash` credit once - `transfers-night.ts:185-208` (source-verified) |
| Shortfall | Uncovered amount becomes an obligation, not a second cash hit - `transfers-night.ts:209-218` (source-verified) |
| NAV | Cash falls and the obligation liability is counted by NAV (source-verified by construction) |
| **Alarm with no loss path** | Investigation only clears an alert; no settlement - `farm-security.ts:379-427` (source-verified) |

## Trace

Events -> `theftNight` -> `theftDeterrenceFactor` -> ledger post -> NAV via cash and
obligations. The loss is cash-only (never inventory), which is consistent with the
`losses`/`cash` entry but means controls protect cash, not stored crops or machines.
