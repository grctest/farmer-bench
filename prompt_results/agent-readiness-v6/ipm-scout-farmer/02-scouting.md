# Stage 2 - Scouting

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `scout_field` registered; paid visit focus |
| Reachable | Pass - cash/owner hours for paid, free walk otherwise |
| Executed | Pass (source) - record appended |
| Effective | **Partial** - zone scope changes the read but persists a field-level record (`IPM-02`) |
| Observable/recoverable | Pass - noisy observation with an 80% band |
| Settled/durable | Pass (source) - bounded history |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Cost is 1,500 c + 25 c/ac; owner time 0.5-4 h | `src/farmbench/engine/scouting.ts#scoutingCostCents`, `#scoutingOwnerHours`, `#SCOUTING_BASE_FEE_CENTS`, `#SCOUTING_CENTS_PER_ACRE` | SV |
| Observation clamps the multiplier and publishes a band | `#scoutingObservation`, `#scoutingTruth` | SV |
| Records are prepended and capped at 12 | `#appendScoutingRecord`, `#SCOUTING_HISTORY_LIMIT` | SV |
| Record identity is field + focus only | `#createScoutingRecord` (returns `fieldId`, `focus`) | SV |
| Zone scoping is read-only | `src/farmbench/tools/registry/field-work.ts` (`scout_field`, lines 699-716) | SV |
| Spray gate requires a fresh matching-guild read | `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock` | SV |

## Trace

- Tool: `scout_field` (`*`).
- Availability: field; cash for paid visit.
- Handler mutation: scouting history.
- Night: none.
- Persisted state: bounded records.
- Observation: report.
- Ledger/NAV: visit fee.
- Rejection/recovery: unknown zone `ZONE_NOT_FOUND`.

## Notes

`IPM-02`: `ScoutingRecord` carries no `zoneId`, so a zone-focused scout is indistinguishable from a whole-field one in history and in the spray gate.
