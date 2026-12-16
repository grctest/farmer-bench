# Stage 4 - Delivery (what accepted jobs execute)

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass |
| Reachable | Pass |
| Executed | **Partial** - the work order is created and completed synchronously inside `acceptCustomJob`; no machine or operator is bound |
| Effective | **Partial** - the field effect applies only when the caller declares clean completion (`F26-03`) |
| Observable/recoverable | Pass - `workOrderId` and `contractorCapacityPct` returned |
| Settled/durable | Pass (source) |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Clean completion creates `CJ-<offerId>` and applies the operation | `src/farmbench/engine/custom-job-market.ts#customJobFieldEffect` | SV |
| The ordered service maps to a contractor service | `FIELD_SERVICE_CONTRACTOR` in the same module | SV |
| Field is resolved by client id or parcel id | `customJobFieldEffect` (`candidate.id === offer.clientId || candidate.parcelId === offer.clientId`) | SV |
| Contractor capacity is consumed before execution | `bookContractor` call in `customJobFieldEffect` | SV |
| Operation completion posts machine fuel/wear when a machine is present | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | SV |

## Trace

- Tool: `accept_custom_job`.
- Availability: published offer, owner hours, licence.
- Handler/engine mutation: work order appended and completed in the same call; field operation effects applied.
- Scheduler/Night: bypassed for this order (no activation, no operator).
- Persisted state: work order exists and is complete; scheduled `CJ-` item.
- Observation: returned `workOrderId`.
- Ledger/NAV: revenue and liability posted; contractor capacity booked.
- Rejection/recovery: if contractor capacity is exhausted the booking is skipped and `workOrderId` is null while revenue still settles.

## Notes

Because `completed` is a caller boolean, a single call can book revenue, standing and a completed field operation without any machine, fuel or elapsed time. That is the `F26-03` defect: the outcome should be derived from the persisted work order (status, completion day versus deadline) rather than the caller.
