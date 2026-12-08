# Stage 1 - Orientation

Read herd/farm welfare scores, bands, premium multipliers, care ages, neglect, housing and
transport readiness, and verify the buyer-standard flag and premium share one persisted source.

## Evidence matrix

| Gate | Result | Evidence |
|------|--------|----------|
| Exposed | Pass | `get_welfare_report` (`src/farmbench/tools/registry/animal-care.ts:884`, phase `*`), `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:136`), `manage_livestock action=inspect` (`src/farmbench/tools/livestock/livestock.ts:91`). |
| Reachable | Pass | Welfare report is domain `livestock`, no phase lock. |
| Executed | Pass | Handler computes `herdWelfare` for one herd or `farmWelfare` for the farm (`animal-care.ts:890-923`). |
| Effective | Pass | Both `meetsMinimumStandard` and `premiumMultiplier` come from the same `score` inside `herdWelfare` (`src/farmbench/engine/livestock-welfare.ts:210-226`). |
| Observable | Pass | Returns per-herd report, farm average, band, minimum, below-standard count, care-duty coverage, BCS trend, mineral balance. |
| Settled | Pass | Read-only; welfare is derived and never stored (description `animal-care.ts:889`). |
| Repeatable | Pass | Pure read. |

## Trace

- Tool/schema: `get_welfare_report` `herdId`.
- Handler: `animalCareToolEntries` (`animal-care.ts:884`).
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: reads herd care/housing/SCC/procedure state.
- Observation/alert: welfare alerts via `observe-alerts.ts:3077-3103`.
- Ledger/NAV: none.
- Source symbols: `herdWelfare` `src/farmbench/engine/livestock-welfare.ts:96`,
  `farmWelfare` `src/farmbench/engine/livestock-welfare.ts:243`.
- Evidence class: source-verified.

## Notes

Within one herd the buyer-standard flag and premium are derived from the same score, satisfying the
intent. Across the farm, `farmMeetsWelfareStandard` requires every herd to clear the minimum
(`belowStandardCount === 0`, `livestock-welfare.ts:280-288`; the head-weighted average is reported
but not used by the flag) while sale-outlet premiums use the individual herd score - the flag can
fail because of one herd even though another herd earns its own premium (WP-50-D, corrected in the
enhancement pass). Orientation itself is fully functional.
