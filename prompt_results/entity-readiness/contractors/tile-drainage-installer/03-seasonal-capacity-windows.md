# Stage 3 - Seasonal capacity windows

**Claim under test:** peak week 38, 3-week spread and only 12 base crew-days x 0.85-1.15 make this the scarcest service; booked share is visible; peak demand can exhaust capacity with `CONTRACTOR_UNAVAILABLE`; the scan finds an off-peak slot.

## Verdict: Partially functional

The curve and the cliff are real for NPC demand and booked windows. Immediate hires do not draw the pool (`TD-02`), so the agent can install tiles repeatedly at peak without exhausting it.

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Pool 12 x 0.85-1.15 | `src/farmbench/engine/contractor-capacity.ts:121-142` | source-verified | Pass - 10..14 crew-days |
| Gaussian share around 38 | `contractor-capacity.ts:150-175` | source-verified | Pass |
| Exhaustion specific | `contractor-capacity.ts:396-431`; `hire-contractor.ts:550-571,713-734` | source-verified | Pass |
| Booked share visible | `src/farmbench/tools/registry/machinery.ts:459-509,1963-1986` | source-verified | Pass |
| Immediate drawdown | `hire-contractor.ts:701-712,1088-1153` | source-verified | Fail (`TD-02`) |
| Off-peak slot findable | `hire-contractor.ts:163-188`; `contractor-capacity.ts:238-264` | source-verified | Pass with `TD-06` caveat |

## Trace

- **Public tool/action.** `hire_contractor`, `get_contractor_market`, `get_machinery_status`.
- **Registration and availability.** Stage 1.
- **Handler.** Quote/booking.
- **Engine mutation.** Booked items persist crew-days; immediate none.
- **Scheduler/Night caller.** Settlement.
- **Persisted state and invariants.** Stage 4.
- **Observation and alerts.** No tiling slice in compact observation (`TD-12`); market tool covers it.
- **Ledger/NAV.** Stage 5.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `TD-02` (High), `TD-06` (Medium).
