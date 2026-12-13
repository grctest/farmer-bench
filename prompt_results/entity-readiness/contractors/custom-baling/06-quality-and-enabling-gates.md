# Stage 6 - Quality of service and enabling-tool gates

**Claim under test:** hay curing, swath moisture and wet-baling spoilage stay live farmer-owned quality gates, not waived by hiring; the observation names the next enabling action; and a caller hay-quality label cannot override persisted weather and crop state.

## Verdict: Fully Functional (Low `BA-06`)

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Curing/moisture owned by the forage path | `src/farmbench/engine/forage.ts:206-220,305-345,414-530,1223+` | source-verified | Pass |
| Wet-baling combustion/sale block | `forage.ts:154-162,309-345` (`WET_BALING_SEVERE_MOISTURE_PCT`, `haySiloHeatingRisk`, `forageLotSaleBlockReason`) | source-verified | Pass |
| Hire does not create or cure forage | `hire-contractor.ts:849-1087`; `coop-system.ts:812-830` | source-verified | Pass |
| Observation names the next action | `src/farmbench/engine/observe-alerts.ts:2711-2725` (`manage_forage`, market, cancel) | source-verified | Pass |
| Recorded-only data names `manage_forage` | `hire-contractor.ts:686,1166-1168` names `haul_load` | source-verified | Fail (`BA-06`, Low) |
| Caller quality label cannot override | no quality label read by the hire or settlement | source-verified | Pass |
| Curing window helper | `forage.ts:1208-1220` (`forageCutWindow`) | source-verified | Pass |

## Trace

- **Public tool/action.** `hire_contractor`, `manage_forage`.
- **Registration and availability.** M/A/E.
- **Handler.** Hire records; forage tools cure/bale.
- **Engine mutation.** Forage state only through the forage path.
- **Scheduler/Night caller.** Forage Night pass (`advanceForageNight`, `forage.ts:680`) independent of the hire.
- **Persisted state and invariants.** Windrow moisture, rain hits, lot quality.
- **Observation and alerts.** Baling booking alert with curing risk.
- **Ledger/NAV.** Separate.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `BA-06` (Low): recorded-only payload should name `manage_forage` for baling.
