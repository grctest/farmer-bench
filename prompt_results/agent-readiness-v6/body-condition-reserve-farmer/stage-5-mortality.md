# Stage 5 — Mortality

Verdict: **fully functional**
Evidence: source-verified.

## Question
Does shortage mortality flow from Night sufficiency through head loss, movement records, cash/asset value and sale eligibility, and do timely top-ups avert it?

## Trace

| Element | Value |
|---|---|
| Engine | `src/farmbench/engine/livestock-reserves.ts#dailyMortality`, `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` (integer head loss + carried mortality debt), `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| System | `src/farmbench/engine/livestock.ts#createLivestockSystem` registered by `src/farmbench/engine/systems.ts#createStandardSystems` |
| Value settlement | `src/farmbench/engine/livestock-value.ts#applyMortalityWriteDown` / `#livestockWriteOffEntries`; asset credit and mortality expense
| Movement | death rows enter `herd.movements` and dead stock enters the disposal clock |
| Sale eligibility | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` plus deadstock refusal
| Persisted state | `herd.head`, `herd.valueCents`, movements, deadlines
| Observation/alert | reserve alerts before head loss; mortality notices
| Ledger/NAV | write-off reduces livestock asset and NAV once
| Invariant | `assertLivestock`, ledger agreement
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass (mortality rates rise with real shortfall inputs); Observable pass (coverage days + alerts precede loss); Settled pass; Repeatable pass.

## Note
Timely top-ups change the next tick's sufficiency inputs, so the same day's mortality term is lower; this is source-derived, not runtime-measured.
