# Stage 7 - Cancellation, penalties and failure modes

**Claim under test:** 25% of locked cost, -3 standing, no field-effect/cash/crew-day mint, and specific failures (peak exhaustion, no-till refusal, untrafficable field, missing field, wrong phase, below quote, external labour off, survivable RangeError with a rebooking path).

## Verdict: Fully Functional (Medium `TL-04`)

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| 25% term | `src/farmbench/engine/contractor-capacity.ts:102,456-467` | source-verified | Pass |
| Cancel tool | `src/farmbench/tools/registry/machinery.ts:1991-2045` | source-verified | Pass |
| -3 standing | `src/farmbench/engine/coop-system.ts:609-638` | source-verified | Pass |
| One-shot forfeiture | `coop-system.ts:582-640` | source-verified | Pass |
| No field-effect mint on cancel | `coop-system.ts:582-640` | source-verified | Pass |
| Unaffordable penalty | `coop-system.ts:591-618` | source-verified | `TL-04` |
| Peak exhaustion | `contractor-capacity.ts:396-431` | source-verified | Pass |
| No-till refusal | `hire-contractor.ts:298-309`; `coop-system.ts:1076-1099` | source-verified | Pass |
| Untrafficable field | `hire-contractor.ts:310-324`; `coop-system.ts:1100-1138` | source-verified | Pass |
| Missing field | `hire-contractor.ts:277-280` | source-verified | Pass |
| Wrong phase | `src/farmbench/runner/dispatcher.ts:1100-1114` | source-verified | Pass |
| Below quote | `hire-contractor.ts:578-593` | source-verified | Pass |
| External labour off | `src/farmbench/tools/registry.ts:971-973`; `dispatcher.ts:1118-1128` | source-verified | Pass |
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

- `TL-04` (Medium).
