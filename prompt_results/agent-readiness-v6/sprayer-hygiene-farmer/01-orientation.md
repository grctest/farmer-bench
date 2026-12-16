# Stage 1 - Orientation

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `manage_sprayer`, `get_field_status`, `get_spray_stop_status`, `get_notices` registered |
| Reachable | Pass - M/A/E for `manage_sprayer` |
| Executed | Pass (source) - status action reads the seam |
| Effective | Pass (source) - residues, storage expiry, field contamination, REI/PHI from state |
| Observable/recoverable | Pass - alerts name enabling tools |
| Settled/durable | n/a - read |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| One `manage_sprayer` entry dispatches the actions | `src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries` | SV |
| Status reads the same seam the invariant validates | `src/farmbench/engine/sprayer-hygiene.ts#hygieneFor`; `src/farmbench/engine/state/invariants-extra.ts#assertSprayerHygieneState` | SV |
| Alerts are published | `src/farmbench/engine/sprayer-hygiene.ts#sprayerHygieneAlerts` | SV |
| REI/PHI state reaches the field readout | `src/farmbench/engine/observe.ts#buildObservation` | SV |

## Trace

- Tool: `manage_sprayer action=status`.
- Availability: phase M/A/E.
- Mutation: none.
- Night: inspections via compliance pass.
- Persisted state: machines, residues, storage, notices, contamination.
- Observation: hygiene alerts.
- Ledger/NAV: none.
- Rejection: `NOT_FOUND` names `manage_sprayer register`.

## Notes

Status is the discovery surface; the seam is optional and canonically omitted when absent.
