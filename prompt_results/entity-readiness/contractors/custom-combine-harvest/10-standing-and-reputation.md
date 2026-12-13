# Stage 10 - Standing and reputation consequences

**Claim under test:** honouring gives +2 and cancellation gives -3; the next booking reads the updated score; 0/50/100 maps to 0.8/1.0/1.2 capacity; and the score is persisted and surfaced.

## Verdict: Fully functional (Low `CH-11`)

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| +2 honouring (immediate) | `src/farmbench/tools/registry/machinery/hire-contractor.ts:1139-1153` | source-verified | Pass |
| +2 honouring (booked) | `src/farmbench/engine/coop-system.ts:1252-1279` | source-verified | Pass |
| -3 cancellation/forfeiture | `src/farmbench/engine/coop-system.ts:609-638` | source-verified | Pass |
| Score persisted | `src/farmbench/engine/reputation.ts:208-261` | source-verified | Pass - written into `state.reputation.counterparties` |
| 0.8/1.0/1.2 mapping | `src/farmbench/engine/contractor-capacity.ts:499-514` | source-verified | Pass - `0.8 + score/250` |
| Next booking reads updated score | `src/farmbench/tools/registry/machinery/hire-contractor.ts:135-144` | source-verified | Pass |
| Trusted band authority | `src/farmbench/engine/reputation.ts:96-106` (`REPUTATION_TRUSTED_MIN_SCORE = 85`) | source-verified | Pass |
| Score surfaced | `src/farmbench/tools/registry/machinery.ts:1982-1983`; `src/farmbench/engine/observe-views.ts:5011-5012` (`contractorScore`, `contractorBand`) | source-verified | Pass |
| Alert for forfeiture names the right tool | `src/farmbench/engine/observe-alerts.ts:3803` (`CONTRACTOR_BOOKING_FORFEITED: 'spray_field'`) | source-verified | Fail - wrong for combine (`CH-11`) |

## Trace

- **Public tool/action.** `hire_contractor`, `cancel_contractor_booking`, `get_contractor_market`.
- **Registration and availability.** As stage 1.
- **Handler.** Both honour and forfeit call `adjustReputation` on `COUNTERPARTY.contractor`.
- **Engine mutation.** `adjustReputation` clamps to 0..100 and writes the record.
- **Scheduler/Night caller.** Night settlement/forfeiture.
- **Persisted state and invariants.** `score`, `defaults`, `violations`, `lastUpdateDay/YearIndex`, `lastReason`.
- **Observation and alerts.** Score and band in the contractor slice and the market tool.
- **Ledger/NAV.** Standing is not a NAV item.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `CH-11` (Low): the forfeiture notice's enabling tool is hard-coded to `spray_field` for every contractor service.
