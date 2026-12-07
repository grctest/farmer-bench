# Stage 4 — Planting and tending

Tools: `plant_field`, `manage_greenhouse scout/beneficials`, `release_beneficials`, normal spray work orders.

## Evidence matrix
| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `greenhouseToolEntries`; beneficials registry |
| Reachable | PASS | Label/REI + weather windows |
| Executed | PASS (source) | `scoutGreenhouse` (`greenhouse-climate.ts:527`), `releaseBeneficials` (`engine/beneficials.ts:133`) |
| Effective | PASS | `beneficialFieldFactor` (`beneficials.ts:283`); sticky count bounded `MAX_STICKY_COUNT` (`greenhouse-climate.ts:547-549`) |
| Observable | PASS | Noisy sticky counts, no raw pressure field |
| Settled/durable | PASS | Climate beneficial release records (`greenhouse-climate.ts:498-524`) |
| Repeatable/economical | PARTIAL | Biological efficacy unproven |

## Trace
- Tool/schema: scout/beneficials actions; spray work orders.
- Registration/availability: greenhouse + work-order groups.
- Handler: `scoutGreenhouse`, `release_beneficials`.
- Engine mutation: `lastScoutDay`, climate release records.
- Scheduler/Night caller: `advanceGreenhouseNight` ages releases (`:402-403`, `:470-471`).
- Persisted state/invariants: `activeGreenhouseBeneficialReleases` bounded by `MAX_BENEFICIAL_RELEASES_PER_FIELD`.
- Observation/alert: sticky counts + disease factor.
- Ledger/NAV: scouting fee, beneficial cost.
- Evidence class: source-verified.
