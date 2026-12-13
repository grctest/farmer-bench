# Stage 1 - Orientation

Persona reads herd/farm welfare scores, bands, premium multipliers, care ages, neglect, housing and transport readiness. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Tool | Source | Domain | Phase |
| --- | --- | --- | --- |
| `get_welfare_report` | `src/farmbench/tools/registry/animal-care.ts:856-911` | `livestock` | `*` |
| `get_herd_status` | `src/farmbench/tools/registry/foundation.ts:130-...` | `livestock` | `*` |
| `manage_livestock action=inspect` | `src/farmbench/tools/livestock/livestock.ts:88-101` | `livestock` | `M/A/E` |

`get_welfare_report` is provider-visible and non-placeholder (`registry.ts:787,986`) with no `available`/`prerequisite` predicate; `manage_livestock` is gated by herd ownership (`livestock.ts:98-99`).

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | one entry each, correct phase | pass | entries above | source-verified |
| Reachable | available without hidden prerequisites | pass | `availableToolsForState` (`registry.ts:955-979`) | source-verified |
| Executed | per-herd report when `herdId` matches, else farm aggregate | pass | `animal-care.ts:874-910` | source-verified |
| Effective | score, band, minimum-standard flag and premium all come from one `herdWelfare` call | pass | `livestock-welfare.ts:96-227` | source-verified |
| Effective | buyer-standard flag and premium are the same persisted signals | pass (`meetsMinimumStandard: score >= WELFARE_MINIMUM_STANDARD`, `premiumMultiplier: welfarePremiumMultiplier(score)`) | `215-216` | source-verified |
| Effective | housing inputs reflected | pass | `HOUSING_GUIDE_MATRIX[housingKind].welfareHousingPoints` (`112-120`) | source-verified |
| Observable | issues list, component scores, BCS trend, mineral balance | pass | `animal-care.ts:886-905` | source-verified |
| Recoverable | an unknown `herdId` silently returns the farm aggregate | partial | `874-910` | source-verified |
| Durable | reads only | pass | - | source-verified |

## Trace

1. `get_welfare_report` reads `herdId` (snake_case is mirrored by `normalizeToolArgKeys`, `registry-types.ts:358-406`), finds the herd, and returns `herdWelfare(state, herd)` plus care-duty coverage, optional BCS trend and mineral balance.
2. Without a matching herd it returns `farmWelfare(state)` (head-weighted average, band, minimum score, below-standard count).
3. `herdWelfare` composes space (head vs `HERD_HOUSING_CAPS`), housing-kind points, health (20%), bedding (poultry litter), dairy SCC, care ledger, facility adequacy and procedure history into a 0..100 score; all inputs are persisted fields or derived helpers, none from caller labels.
4. `get_herd_status` and `inspect` expose the same herd fields (housing, health, breed status, reserves, care) that the welfare score reads.
5. No ledger or state write.

## Notes

- The tool description promises "buyer-standard status and premium multiplier" and they are consistent by construction (one score).
- `farmMeetsWelfareStandard` requires every herd to clear the minimum, while `averageScore` may still look healthy - consumers of the average can be misled (see stage 6).
