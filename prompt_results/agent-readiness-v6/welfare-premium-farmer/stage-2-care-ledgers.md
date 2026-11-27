# Stage 2 — Care ledgers (welfare-premium farmer)

**Stage verdict: Fully functional (technical).** Care tasks and workforce rounds record feed/water/bedding/cleaning/vaccine/deworm/foot-trim/shear/vet/disposal duties with state-derived intervals, neglect and recovery. The dated feed-NAV mint is closed. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `husbandry_task task=...` | `task`, `herdId`, `inventoryLotId`/`lotId` | `animalCareToolEntries` `src/farmbench/tools/registry/animal-care.ts:301` | `recordCareTask` `src/farmbench/engine/care.ts:368`; `creditCareReserves` :456 | Night care/neglect pass | `careStatus`, `herdIsNeglected` | source-verified |
| `manage_workforce roster\|run_round\|gaps` | action | `workforceToolEntries` | standing care coverage | Night | gaps | source-verified |

## Complete trace

`creditCareReserves` refuses a feed credit unless a matching kg inventory lot exists with enough quantity (`care.ts:482-490`), removes the taken kg and proportional value from that lot, adds them to `feedReserveKg`/`feedReserveValueCents`, and posts a balanced `feed` debit / `inventory` credit ledger entry. Water credit is capped at one published day so repeated calls cannot mint free water. The handler validates the lot id before calling (`animal-care.ts:456-473`), so a caller cannot assert feed without paying for it (WP-01 closed).

## Findings raised in this stage

- None.
