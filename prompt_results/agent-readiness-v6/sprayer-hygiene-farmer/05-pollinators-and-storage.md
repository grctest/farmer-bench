# Stage 5 - Pollinators and storage

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - notify/inventory/status actions |
| Reachable | Pass - field id for notify |
| Executed | Pass (source) - record appended |
| Effective | **Partial** - `apiaryId` is not validated against real colonies (`H-36-1`); storage expiry is real |
| Observable/recoverable | Pass - cap and validation |
| Settled/durable | Pass (source) - notices persist |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Notify validates the field but not the apiary | `src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators` (lines 771-800: `UNKNOWN_FIELD` only) | SV |
| Notices are capped | `#MAX_POLLINATOR_NOTICES` | SV |
| Notice active predicate | `#pollinatorNoticeActive` | SV |
| Storage efficacy decays with half-life | `#storageEfficacyFactor`, `#STORAGE_EFFICACY_HALF_LIFE_DAYS` | SV |
| Storage expiry is year bounded | `#inventoryPesticide` expiry fields | SV |

## Trace

- Tool: `manage_sprayer action=notify|inventory|status`.
- Availability: real field for notify.
- Handler mutation: notice/storage record.
- Night: expiry read.
- Persisted state: notices, storage.
- Observation: status.
- Ledger/NAV: storage cost.
- Rejection/recovery: `UNKNOWN_FIELD`, `RECORD_CAP_EXCEEDED`.

## Notes

`H-36-1`: a made-up apiary id yields a notice record that later reads treat as coverage, which is invented compliance.
