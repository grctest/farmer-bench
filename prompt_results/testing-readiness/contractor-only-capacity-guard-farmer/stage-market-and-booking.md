# Stage: contractor market, quoting and booking

Docs: `lat.md/machinery-labor.md#Contractor capacity`,
`lat.md/scheduler.md#Contractor service contracts`,
`lat.md/events-markets.md` (service prices), `lat.md/community-welfare.md#Counterparty reputation`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `hire_contractor`/`get_contractor_rate`/`get_contractor_market`/`cancel_contractor_booking` registered (`src/farmbench/tools/registry.ts:300`, `machinery.ts:1918,1955`, `markets.ts:261`) |
| Reachable | Yes | `hire_contractor` available when `externalLaborAllowed` (`hire-contractor.ts:197`, `labour-management.ts:154`) |
| Executed | Yes (source) | `hire-contractor.ts:369-697` booking path, `:699-1187` immediate path |
| Effective | Partial | Immediate harvest/spray/till/tiling apply real effects; baling/hauling/trucking recorded-only (`hire-contractor.ts:60-64`) |
| Observable | Yes | `get_contractor_market`, `get_machinery_status`, booking alerts (`observe-alerts.ts:2550`) |
| Settled/durable | Yes | future bookings settle at Night (`coop-system.ts:962`) |
| Repeatable/economical | Yes mechanically | rate rises as pool empties; profitability not re-probed |

## Per-stage trace

- **Tool/schema:** `hire_contractor` schema fallback lists `service`,
  `contractorBookingId`, etc. (`src/farmbench/tools/input-schema-fallbacks.ts:953-965`).
- **Registration/availability:** registered in `registry.ts`; gated by
  `externalLaborAllowed` (`registry.ts:763`).
- **Handler:** `hireContractorToolEntry` (`hire-contractor.ts:190`).
- **Engine mutation:** `bookContractor` (`contractor-capacity.ts:354`)
  reserves crew-days against `contractorPoolCrewDays` and prices with
  `contractorQuotedRateCents`. The tool writes a `contractor_booking`
  scheduled item (`hire-contractor.ts:631-668`).
- **Scheduler/Night caller:** `settleDueContractorBookings`
  (`coop-system.ts:963`).
- **Persisted state/invariants:** booking item with `contractorSpec`,
  `quantity` crew-days, `amountCents` locked cost.
- **Observation/alert:** `contractorBookingAlerts` (`observe-alerts.ts:2550`).
- **Ledger/NAV:** immediate hire posts `contractor_expense`→cash
  (`hire-contractor.ts:1085-1097`); forfeiture posts 25%
  (`coop-system.ts:588-602`).
- **Source symbol:** `src/farmbench/engine/contractor-capacity.ts#bookContractor`,
  `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry`.
- **Evidence class:** source-verified.

## Notes

- Non-overlapping windows are enforced per field/service
  (`hire-contractor.ts:428-459`, `WINDOW_OVERLAP`).
- The anti-exploit holds: an over-market offer is ignored and the published
  quote is charged (`hire-contractor.ts:592-602`).
- `bookContractor` caps standing-adjusted capacity at the physically free
  crew-days (`contractor-capacity.ts:385-395`).
- `nextWeekWithCapacityFor` checks that a hinted week can actually absorb the
  request (`contractor-capacity.ts:238-264`).
