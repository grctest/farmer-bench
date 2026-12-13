# Stage 7 - Cancellation, penalties and failure modes

**Claim under test:** 25% of locked cost, -3 standing, no grain/cash/crew-day mint, specific failures (peak exhaustion, missing field, wrong phase, below-quote, external labour off, survivable RangeError), and a cancelled recorded-only hire leaves no phantom delivery receivable.

## Verdict: Fully Functional (Medium `HU-04`)

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| 25% term | `src/farmbench/engine/contractor-capacity.ts:102,456-467` | source-verified | Pass |
| Cancel tool | `src/farmbench/tools/registry/machinery.ts:1991-2045` | source-verified | Pass |
| -3 standing | `src/farmbench/engine/coop-system.ts:609-638` | source-verified | Pass |
| One-shot forfeiture | `coop-system.ts:582-640` | source-verified | Pass |
| No mint | `coop-system.ts:582-640`; `machinery.ts:1991-2045` | source-verified | Pass |
| No phantom receivable | `hire-contractor.ts:1088-1100` posts expense/cash only; no receivable on cancel | source-verified | Pass |
| Unaffordable penalty | `coop-system.ts:591-618` | source-verified | `HU-04` |
| Peak exhaustion | `contractor-capacity.ts:396-431` | source-verified | Pass |
| Missing field | `hire-contractor.ts:277-280` | source-verified | Pass |
| Wrong phase | `src/farmbench/runner/dispatcher.ts:1100-1114` | source-verified | Pass |
| Below-quote | `hire-contractor.ts:578-593` | source-verified | Pass |
| External labour off | `src/farmbench/tools/registry.ts:971-973`; `dispatcher.ts:1118-1128` | source-verified | Pass |
| RangeError survivable | `commercial-helpers.ts:20-22`; guarded `contractor-capacity.ts:338-341` | source-verified | Pass |

## Trace

- **Public tool/action.** `cancel_contractor_booking`, `hire_contractor`.
- **Registration and availability.** M/A/E.
- **Handler.** Cancel prices from `amountCents`, checks cash, settles forfeiture.
- **Engine mutation.** Ledger, cash, scheduled removal, notice, reputation.
- **Scheduler/Night caller.** Expiry/window forfeiture.
- **Persisted state and invariants.** No negative cash; booking removed.
- **Observation and alerts.** Forfeiture notices.
- **Ledger/NAV.** One entry when affordable.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `HU-04` (Medium).
