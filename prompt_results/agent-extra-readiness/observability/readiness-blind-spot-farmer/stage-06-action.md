# Stage 6 - Action

## Contract

The named tool must actually resolve the due chore and settle it in state
(prompt lens; `lat.md/community-welfare.md#Animal care`).

## What works (source-verified)

- `husbandry_task` (`src/farmbench/tools/registry/animal-care.ts:344`)
  validates `herdId` and `task` against `CARE_TASKS`
  (`engine/care.ts:15-33`), pays the published cost, records the care ledger and
  applies health delta through `recordCareTask` (`care.ts:517-594`):
  `feed`/`water` stamp the feed/water fields, bedding/clean/pen_cleaning stamp
  bedding, vet/vaccinate/deworm stamp vet, inspect stamps inspection.
- The tool returns structured `PREREQUISITE` / `WATER_EMPTY` codes with an
  enabling tool when water or feed prerequisites are missing
  (`animal-care.ts:398-430,540-565`).
- `manage_workforce` is the crew duty tool referenced by readiness rows
  (`observe-views.ts:4085`).

## What is broken or missing

- **R-01 (Medium):** for a `pen_cleaning_due` or `*_reserve_empty` reason the
  agent has no published task id to pass; `husbandry_task` would reject the
  reason string (`animal-care.ts:376-383`).
- **R-05 (Low):** the `husbandry_task` description advertises only
  "feed, water, bedding, clean, vaccinate, deworm, foot_trim, shear, inspect,
  vet or dispose" (`animal-care.ts:351-354`), but `CARE_TASKS` also accepts
  `pen_cleaning`, `milking`, `tank_check`, `breeding` and `pond`
  (`care.ts:15-33`). An agent reading the description would not know
  `pen_cleaning` is the fix for `pen_cleaning_due`.
- **R-04 (Low):** `lat.md/community-welfare.md:55` says "all 15 tasks", but
  `CARE_TASKS` contains 16 (`care.ts:15-33`).

## Evidence

| Claim | Source |
| --- | --- |
| Task validation and settlement | `animal-care.ts:344-383`; `care.ts:517-594` |
| Structured prerequisites | `animal-care.ts:398-430,540-565` |
| Reason/task mismatch | `care.ts:15-33,402-452`; `animal-care.ts:351-354` |
| Doc count mismatch | `community-welfare.md:55`; `care.ts:15-33` |

Whether the chore settles and clears the reason in a live run: **not
re-probed**.
