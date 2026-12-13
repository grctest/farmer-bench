# Stage 8 - Interaction with fields, herds, machines and staff

**Claim under test:** the booking consumes a real `fieldId` in M/A/E but changes no crop/soil state; hired `bale_straw` crew-days substitute for an unavailable owned baler/operator without double-counting; feed quality, livestock FCR and stored feed change only through the farmer's curing/storage actions; and the service stays distinct from hauling, trucking, combine and till.

## Verdict: Fully Functional (Low `BA-07`)

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Real field and phase | `hire-contractor.ts:277-324,633-665,196` | source-verified | Pass |
| No field/crop/soil change | `hire-contractor.ts:849-1087` (no bale branch); `coop-system.ts:824-830,881` | source-verified | Pass |
| No machine wear/fuel | `hire-contractor.ts:1101-1103,1182-1184` | source-verified | Pass |
| No worker/fatigue write | none in handler | source-verified | Pass |
| Feed/FCR only via forage path | `src/farmbench/engine/forage.ts:1223+`; `advanceForageNight` `:680` | source-verified | Pass |
| Distinct services | `opMap` `hire-contractor.ts:776-787`; recorded-only set `:60-64` | source-verified | Pass |
| Spec start day declared | `src/farmbench/engine/state/record-state.ts:97-114` | source-verified | `BA-07` |

## Trace

- **Public tool/action.** `hire_contractor`.
- **Registration and availability.** M/A/E.
- **Handler.** Booked/immediate.
- **Engine mutation.** Ledger only.
- **Scheduler/Night caller.** Settlement.
- **Persisted state and invariants.** Booking lifecycle.
- **Observation and alerts.** Booking row.
- **Ledger/NAV.** Expense.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `BA-07` (Low).
