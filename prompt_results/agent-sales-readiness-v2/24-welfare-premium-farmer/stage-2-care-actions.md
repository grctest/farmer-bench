# Stage 2 — Care actions

The agent needs care actions that actually move the welfare score upward and can verify the change. **Partly works:** `husbandry_task` charges cash and updates the care ledger that feeds `herdWelfare`, but the tool reports no before/after score and the score is derived rather than stored, so the agent cannot plan or confirm the investment.

## What works

- `husbandry_task` (`src/farmbench/tools/registry/animal-care.ts:216-294`) validates the task against `CARE_TASK_SPECS` (`:256`), charges `spec.costCents` through `payCost` (`:257-269`) and calls `recordCareTask` (`:270`), then credits feed/water reserves (`:274-281`). [[lat.md/community-welfare#Animal care]]
- `recordCareTask` (`src/farmbench/engine/care.ts:291`) writes the dated care ledger; `careStatus` (`:213-332`) derives feed/water/bedding ages and neglect, which `herdWelfare` scores at `src/farmbench/engine/livestock-welfare.ts:138-170` (bedding, care score, facilities).
- Housing choice is set at purchase (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1060-1075`) and contributes up to 20 points (`herdWelfare:100-109`), so there is a real housing lever. [[lat.md/community-welfare#Housing and pasture]]

## What is broken or missing for an AI agent

- **F-04:** `husbandry_task` returns no `beforeScore`/`afterScore`; `herdWelfare` is pure and no score/history field is persisted (`livestock-welfare.ts:84-197`). The agent cannot verify that spend moved the score that sets cash.
- **F-02:** `recordWelfareViolation` (`livestock-welfare.ts:251-256`) is never called for a neglected herd or a sub-50 sale, so care neglect carries no buyer-visible record.
- Stale feed (1 day), water (1 day) and bedding (7 days) penalties are applied inside `careStatus` (`care.ts:221-231`), but the observation only lists due reasons (`observe.ts#HerdObservation`), not the score impact.
- Range housing cannot be retrofitted mid-season; `buyLivestock` accepts `housing` only at purchase (`registry-livestock-sales.ts:1062-1064`). [[lat.md/community-welfare#Housing and pasture]]

## How to fix

1. Return `beforeScore`/`afterScore` (and the changed components) from `husbandry_task`, computed with `herdWelfare` before and after the ledger write.
2. Persist a bounded welfare history on the livestock night pass and add decay alerts with `enablingTool:'husbandry_task'`.
3. Add a paid mid-season `retrofit_housing` action validated by `checkHousingCapacity` (`src/farmbench/engine/housing.ts`). [[lat.md/tool-catalog#Field and animals]]

## Evidence

`src/farmbench/tools/registry/animal-care.ts:216-294`; `src/farmbench/engine/care.ts:291`; `src/farmbench/engine/livestock-welfare.ts:84-197,251-256`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:1060-1075`; `src/farmbench/engine/housing.ts#checkHousingCapacity`. Probe unavailable (shared-mount EIO).
