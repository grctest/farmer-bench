# Stage 6 - Cost settlement

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - scheduler, machinery, crew, contractor tools |
| Reachable | Pass |
| Executed | Pass (source) |
| Effective | Pass (source) - fuel/wear/repair/crew each post once |
| Observable/recoverable | Pass |
| Settled/durable | Pass (source) - balanced ledger |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Work-order fuel/wear posts in the scheduler | `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts` | SV |
| Machinery Night pass posts machine costs | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | SV |
| Future contractor bookings settle at Night | `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` (labor-system.ts:550) | SV |
| Crew bookings charge immediately | `src/farmbench/engine/harvest-logistics.ts#bookCustomCrew` | SV |
| Ledger rejects unbalanced entries | `src/farmbench/engine/ledger.ts#postLedgerEntry` | SV |

## Trace

- Tools: harvest/crew/contractor.
- Availability: resources.
- Handler mutation: ledger.
- Night: scheduler, machinery, labour.
- Persisted state: scheduled items, machine records.
- Observation: notices.
- Ledger/NAV: each cost once.
- Rejection/recovery: duplicate keys.

## Notes

Immediate crew charge versus deferred contractor settlement is the sharp distinction; both are once-only.

## Assessment

No duplicate crew/fuel/wear charge was found in source.
