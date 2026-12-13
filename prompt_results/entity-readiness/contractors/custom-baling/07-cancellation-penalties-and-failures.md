# Stage 7 - Cancellation, penalties and failure modes

**Claim under test:** 25% of locked cost, -3 standing, no feed/cash/crew-day mint, specific failures (peak exhaustion, missing field, wrong phase, below-quote, external labour off, rain-ruined swath, survivable RangeError), and no phantom feed inventory after cancellation.

## Verdict: Fully Functional (Medium `BA-03`)

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| 25% term | `src/farmbench/engine/contractor-capacity.ts:102,456-467` | source-verified | Pass |
| Cancel tool | `src/farmbench/tools/registry/machinery.ts:1991-2045` | source-verified | Pass |
| -3 standing | `src/farmbench/engine/coop-system.ts:609-638` | source-verified | Pass |
| One-shot forfeiture | `coop-system.ts:582-640` | source-verified | Pass |
| No feed mint | `coop-system.ts:582-640`; `machinery.ts:1991-2045` | source-verified | Pass |
| No phantom feed after cancel | no inventory write on the hire/cancel path | source-verified | Pass |
| Unaffordable penalty | `coop-system.ts:591-618` | source-verified | `BA-03` |
| Peak exhaustion | `contractor-capacity.ts:396-431` | source-verified | Pass |
| Missing field | `hire-contractor.ts:277-280` | source-verified | Pass |
| Wrong phase | `src/farmbench/runner/dispatcher.ts:1100-1114` | source-verified | Pass |
| Below-quote | `hire-contractor.ts:578-593` | source-verified | Pass |
| External labour off | `src/farmbench/tools/registry.ts:971-973`; `dispatcher.ts:1118-1128` | source-verified | Pass |
| Rain-ruined swath | `forage.ts:305-345` blocks the sale; the hire is unaffected | source-verified | Pass - quality risk stays with the farmer |
| RangeError survivable | `commercial-helpers.ts:20-22`; guarded `contractor-capacity.ts:338-341` | source-verified | Pass |

## Trace

- **Public tool/action.** `cancel_contractor_booking`, `hire_contractor`.
- **Registration and availability.** M/A/E.
- **Handler.** Cancel prices from `amountCents`.
- **Engine mutation.** Ledger, cash, removal, notice, reputation.
- **Scheduler/Night caller.** Forfeiture.
- **Persisted state and invariants.** No negative cash.
- **Observation and alerts.** Forfeiture notices.
- **Ledger/NAV.** One entry when affordable.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `BA-03` (Medium).
