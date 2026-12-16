# Stage 4 - Rinsate

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `manage_sprayer action=rinsate` |
| Reachable | Pass - registered machine, records under cap |
| Executed | Pass (source) - legal and illegal paths |
| Effective | Pass (source) - illegal path has a seeded detection roll |
| Observable/recoverable | Pass - insufficient funds and cap rejections |
| Settled/durable | Pass (source) - ledger posted once |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Legal and illegal disposal paths | `src/farmbench/engine/sprayer-hygiene.ts#disposeRinsate` | SV |
| Records are idempotent and uniquely id'd | `#rinsateRecordIdFor` | SV |
| Default is legal | `src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries` | SV |
| Rinsate records bounded | `#MAX_RINSATE_RECORDS` (via invariant) | SV |

## Trace

- Tool: `manage_sprayer action=rinsate`.
- Availability: registered sprayer.
- Handler mutation: rinsate record, ledger.
- Night: none.
- Persisted state: bounded records.
- Observation: status.
- Ledger/NAV: disposal cost/fine.
- Rejection/recovery: `NOT_FOUND` -> register; `INSUFFICIENT_FUNDS`.

## Notes

The illegal path is priced and detectable, not free.
