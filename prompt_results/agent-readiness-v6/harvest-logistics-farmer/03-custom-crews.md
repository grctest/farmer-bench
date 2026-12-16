# Stage 3 - Custom crews

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `manage_harvest action=crew` and `hire_contractor` registered |
| Reachable | Pass - cash, future day within 365 |
| Executed | Pass (source) - cash posted; record persisted |
| Effective | Pass (source) - a booked crew with enough pickers covers hand harvest (`registry-work-order-harvest.ts:179`) |
| Observable/recoverable | **Partial** - no cancellation/credit path (`F33-02`) |
| Settled/durable | Pass (source) - one posting |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Booking charges `max(dayRate x days, crop-aware labour x acres)` | `src/farmbench/engine/harvest-logistics.ts#bookCustomCrew` | SV |
| Overlap is refused with `SLOT_FULL` | same function | SV |
| Hand harvest requires a covering crew | `src/farmbench/tools/registry-work-order-harvest.ts#handHarvestCrewCovers` (line 179) | SV |
| Crews are capped at 8 | `#MAX_CUSTOM_CREWS` | SV |
| Contractor bookings settle at Night through a separate path | `src/farmbench/engine/coop-system.ts#settleDueContractorBookings`, called from `src/farmbench/engine/labor-system.ts:550` | SV |

## Trace

- Tools: `manage_harvest action=crew` (M/A/E), `hire_contractor` (M/A/E).
- Availability: window in [today, 365], cash.
- Handler mutation: ledger contractor_expense/cash; crew record.
- Night: only the separate contractor booking path settles at Night; the crew record has no Night caller.
- Persisted state: crew list.
- Observation: status.
- Ledger/NAV: cash reduced immediately.
- Rejection/recovery: `SLOT_FULL`, `INSUFFICIENT_FUNDS`, `RECORD_CAP_EXCEEDED` - no refund path.

## Notes

`V33-02` is resolved: the crew booking really gates hand harvest. The remaining issue is that a rained-out or unused window is a pure sunk cost with no cancellation or alert.
