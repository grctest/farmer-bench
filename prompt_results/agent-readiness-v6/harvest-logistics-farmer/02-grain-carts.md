# Stage 2 - Grain carts

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `manage_harvest action=cart` registered |
| Reachable | Pass - existing order id |
| Executed | Pass (source) - record appended |
| Effective | **Fail** - starvation risk is alert-only; cart capacity is caller-authored (`V33-01`) |
| Observable/recoverable | Partial - one medium alert above 0.5 |
| Settled/durable | Pass (source) - bounded record persists |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Cart capacity is a caller parameter defaulting to 250 bu | `src/farmbench/engine/harvest-logistics.ts#assignGrainCart` (`cartCapacityBu = CART_CAPACITY_BU`) | SV |
| Starvation risk is `clamp(1 - capacity/900, 0, 1)` | same function; `#COMBINE_THROUGHPUT_BU_H` | SV |
| Only consumers are the alert and status read | `#harvestLogisticsAlerts`; `registry/harvest-logistics.ts` | SV |
| No scheduler or yield path reads cart assignments | grep: `logisticsFor()` callers are harvest-logistics, the tool, and the hand-harvest crew gate | SV |
| Cart id is unique within the record list | `src/farmbench/core/ids.ts#uniqueNoticeId` | SV |

## Trace

- Tool: `manage_harvest action=cart` (M/A/E).
- Availability: order must exist.
- Handler mutation: appends `CartAssignment`.
- Night: none.
- Persisted state: bounded list (12).
- Observation: medium alert if risk > 0.5.
- Ledger/NAV: none.
- Rejection/recovery: `NOT_FOUND`, `RECORD_CAP_EXCEEDED`.

## Notes

The persona's central lever - keeping the combine fed - changes no throughput or yield. The cart is a label, not a machine.
