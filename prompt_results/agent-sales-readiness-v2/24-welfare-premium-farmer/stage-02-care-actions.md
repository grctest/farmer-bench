# Stage 2: Care actions

**Auditor question.** Can the agent take care actions that actually move the welfare score upward?

## Design claim

Care inputs should change persisted herd state that welfare reads.

## Source-verified evidence

`engine/care.ts#CARE_TASK_SPECS` publishes hours/cost/health delta per task (e.g. `vaccinate` +1 health, `vet` +5); `herdWelfare` (`livestock-welfare.ts:88+`) reads persisted care ages from `careStatus` and housing occupancy, so recorded care moves the score. `tools/registry/animal-care.ts` exposes `manage_livestock` care actions; `tools/registry/animal-care.ts:81` imports `COUNTERPARTY` for standing effects on vet actions.

## Runtime / artifact evidence

Source-verified; no care action was exercised by the seed-1 crop-only driver.

## Verdict

**WORKS (source-verified) — care is a persisted input to `herdWelfare`, not a label.**

## Fix

Add a seeded care-then-sale scenario showing a welfare score and cash delta.

