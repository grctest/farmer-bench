# Stage 7 - Cancellation, penalties and failure modes

**Claim under test:** 25% of locked cost is charged on cancellation, the cancelling party loses 3 standing, no chemical effect/cash/crew-days are minted, and each guard fails specifically with a retry path.

## Verdict: Fully functional (Medium `SP-03`, `SP-05`)

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| 25% term | `src/farmbench/engine/contractor-capacity.ts:102,456-467` | source-verified | Pass |
| Cancel tool | `src/farmbench/tools/registry/machinery.ts:1991-2045` | source-verified | Pass |
| -3 standing | `src/farmbench/engine/coop-system.ts:609-638` | source-verified | Pass |
| One-shot forfeiture | `src/farmbench/engine/coop-system.ts:582-640` | source-verified | Pass |
| No mint | `src/farmbench/engine/coop-system.ts:582-640`; `src/farmbench/tools/registry/machinery.ts:1991-2045` | source-verified | Pass |
| Unaffordable penalty | `src/farmbench/engine/coop-system.ts:591-618` | source-verified | Gap (`SP-05`) |
| No-spray forfeiture timing | `src/farmbench/engine/coop-system.ts:974-980` (due at `dueDay`) and `:1189-1201` | source-verified | `SP-03` |
| Peak exhaustion | `contractor-capacity.ts:396-431` | source-verified | Pass |
| Missing field | `hire-contractor.ts:277-280` | source-verified | Pass |
| Wrong phase | `src/farmbench/runner/dispatcher.ts:1100-1114` | source-verified | Pass |
| Below-quote rate | `hire-contractor.ts:578-593,742-763` | source-verified | Pass |
| External labour off | `src/farmbench/tools/registry.ts:971-973`; `src/farmbench/runner/dispatcher.ts:1118-1128` | source-verified | Pass |
| Immediate-use guard | `hire-contractor.ts:984-1010` | source-verified | Only productless (`SP-01`) |
| RangeError survivable | `commercial-helpers.ts:20-22`, guarded `contractor-capacity.ts:338-341` | source-verified | Pass |

## Trace

- **Public tool/action.** `cancel_contractor_booking`, `hire_contractor`.
- **Registration and availability.** M/A/E.
- **Handler.** Cancel prices from `amountCents`, checks cash, calls `settleBookingForfeiture`.
- **Engine mutation.** Ledger, cash, scheduled removal, notice, reputation.
- **Scheduler/Night caller.** Expiry/window forfeiture in `settleDueContractorBookings`.
- **Persisted state and invariants.** No negative cash; booking always removed.
- **Observation and alerts.** Forfeiture notices; `SP-03` timing.
- **Ledger/NAV.** One entry when affordable (`SP-05` otherwise).
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `SP-03` (Medium), `SP-05` (Medium).
