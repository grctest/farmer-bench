# Stage 5 - Harvest and identity

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `harvest_field`, `record_isolation`, `sample_lot`, `file_specialty_document` registered |
| Reachable | Pass - mature, trafficable field; contract/lot |
| Executed | Pass (source) - harvest completion mints the lot |
| Effective | Pass (source) - measured isolation/off-type evidence persists; saved-trait seed blocks |
| Observable/recoverable | Pass - document gate names the filing tool |
| Settled/durable | Pass (source) - lot summary and identity stamps persist |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Identity gates combine cleanout, isolation, off-type, refuge, audit | `src/engine` `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates` (line 1190) | SV |
| Cleanout needs real hours (2/machine + 1/bin) | `#cleanoutHoursRequired`, `#cleanoutEvidenceStatus`, `#cleanoutComplete` | SV |
| Isolation 50 m and off-type 2% | `#IP_ISOLATION_REQUIRED_M`, `#OFF_TYPE_TOLERANCE_PCT` | SV |
| Saved trait seed is blocked with a fine | `#stewardshipAudit` | SV |
| Harvest is one lot-mint choke point | `src/farmbench/engine/harvest.ts#harvestToInventory` | SV |
| Identity gates are evaluated at market-system Night | `src/farmbench/engine/market-system.ts:1606` (`specialtyIdentityGates(...)`) | SV |

## Trace

- Tools: `harvest_field` (`*`), `record_isolation` (M/A/E), `sample_lot` (M/A/E), `file_specialty_document` (M/A/E).
- Availability: stand mature/trafficable; contract id; lot id for sampling.
- Handler/engine mutation: lot minted with variety/programme identity; isolation and sample evidence recorded on the contract/lot.
- Scheduler/Night: harvest completion; market-system Night evaluates identity gates for settlement.
- Persisted state/invariants: lot provenance, chain seed-lot identity, harvest summary.
- Observation: failed gates reported with next tool (`get_specialty_terms`/`sample_lot`).
- Ledger/NAV: harvest cost terms; no premium until settlement.
- Rejection/recovery: caller pass labels/hours are ignored; re-file documents and re-sample.

## Notes

`record_isolation` requires a finite non-negative `distanceM` and a field or lot id; `sample_lot` requires a lot id.
