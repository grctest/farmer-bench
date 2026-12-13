# Stage 3 - Readiness in observation

## Contract

The `Observation` must carry the due chore, the due day and any blocked
capability, per the prompt lens and `lat.md/tools.md#Observations`.

## What works (source-verified)

- `Observation.readiness` is required: `crew` and `herdCare`
  (`src/farmbench/engine/observe.ts#Observation`, lines 2810-2814), assembled at
  `buildObservation` 3921-3930.
- `HerdCareObservation` (`observe.ts:1627-1647`) carries `herdId`, `due`
  reasons, `neglected`, `withdrawalTicks`, `disease`, `housingHeadroom`,
  `beddingAgeDays`, `dueDay`, `dueYearIndex`, `enablingTool` and the declared
  (but unpopulated) `blockedCapabilities`/`alternatives`.
- `herdCareWithDueDay` (`observe.ts:3175-3226`) computes one earliest due day
  across all reasons from `absoluteRunDay` + published intervals; the math
  handles year rollover correctly (`core/calendar.ts:94-102`).
- Herd rows are filtered to problem herds (care reason, health < 70, empty
  reserves, disease, treatments) at `observe-views.ts:4125-4134`, which keeps
  the list bounded and relevant.

## What is broken or missing

- **R-03 (Low):** only one aggregate `dueDay` is published. With
  `due: ['feed','water']` the agent cannot tell which reason is due when; the
  per-reason `last*Days` that `careStatus` computes are dropped except
  `beddingAgeDays` (`observe-views.ts:4155-4179`).
- **R-01 (Medium):** the due reasons are not actionable identifiers (see stage
  2), and `enablingTool` is the generic `husbandry_task` with no task argument.
- `hasLedger` and `healthPenaltyPerDay` are not projected, so a no-ledger herd
  and a healthy herd both show `neglected: false`.

## Evidence

| Claim | Source |
| --- | --- |
| Readiness assembled | `observe.ts:2810-2814,3921-3930` |
| Herd row fields | `observe.ts:1627-1647` |
| Aggregate due day | `observe.ts:3175-3226` |
| Problem-herd filter | `observe-views.ts:4125-4134` |
| Dropped per-reason detail | `observe-views.ts:4155-4179` vs `care.ts:402-452` |

Whether the due day is correct in a live seeded run: **not re-probed**.
