# Stage 2 - Profiles

Discover each beneficial's target pests, efficacy, cost, persistence and crop fit before spending.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `BENEFICIAL_PROFILES` is exported and published in observation. |
| Reachable | Pass | Static catalogue; no state gate. |
| Executed | Pass | Values are the same authority used by release, suppression and provenance. |
| Effective | Pass | Targets, efficacy, cost and persistence drive the handler and quality math. |
| Observable/recoverable | Pass | Every profile carries an enabling tool in the observation catalogue. |
| Settled/durable | N/A | Static constants. |
| Repeatable/economical | N/A | Discovery only. |

## Trace

- **Tool/schema:** `get_observation` exposes the catalogue; `release_beneficials` accepts `beneficialId`/`beneficial_id`.
- **Registration/availability:** static; no phase gate for the read.
- **Handler:** observation maps `Object.values(BENEFICIAL_PROFILES)` to id/name/targets/efficacy/cost/persistence (`src/farmbench/engine/observe.ts:318-325`).
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** none.
- **Observation/alert:** catalogue entry.
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES` (`24-57`); provenance `#beneficialProvenanceId` (`236-244`); provisional/source registers in `src/farmbench/catalog/provisional.ts` and `src/farmbench/catalog/source-register.ts`.
- **Evidence class:** source-verified.

## Stage result

Profiles are fully discoverable. Published efficacy is bounded (0.25-0.4), and the cost is per acre (1,800-2,600 cents), so the economic trade-off is visible before purchase.
