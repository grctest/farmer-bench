# Stage 1 - Orientation

Trace `get_herd_status`, `get_welfare_report`, and `get_observation`: are procedure history, species eligibility, due follow-ups, operator qualifications, and next actions discoverable?

Verdict: **Functional** with one blind spot (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:135-170`), `get_welfare_report` (`src/farmbench/tools/registry/animal-care.ts:858-...`), `get_observation` - all reads, phase `*` or M/A/E. |
| Reachable | No cash or prerequisite for reads. |
| Executed | `herdStatus` publishes `procedures`-derived welfare pieces through `welfareIndex`/`procedureSaleMultiplier` and the herd row (`foundation.ts:283-560`); `get_welfare_report` returns `welfareIndex(state, herd)` from `src/farmbench/engine/livestock-welfare.ts:305`. |
| Effective | `husbandryProcedureScore` reads the persisted procedure records over the last 365 days (`src/farmbench/engine/routine-husbandry.ts:187-200`). |
| Observable | Welfare score, sale multiplier and herd alerts; species eligibility is implied by the procedure table but not enumerated in the status. |
| Follow-ups | **Not discoverable**: `followUpDueDay` is written on a complication (`routine-husbandry.ts:296`) but no status, alert or tool reads it (RP-02). |
| Operator qualifications | `get_machinery_status`/workforce reads expose worker specialties and certifications; the procedure error names `manage_workforce` or `train_worker`. |

## Trace

- `get_welfare_report {}` -> per-herd welfare index (housing, procedure score, health, handling).
- `get_herd_status { herdId }` -> herd row including health, procedures influence and alerts.
- Missing: a due-follow-up list for complications and an explicit per-species procedure eligibility list.
