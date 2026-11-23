# Stage 2 — Care actions

The agent must be able to take actions that actually move the derived welfare score upward before the sale. This works: the `husbandry_task` tool and the `manage_livestock` feed/water actions write a real care ledger and health delta, and `herdWelfare` reads exactly that ledger. The catch is that the score is recomputed, never stored or incremented, so the agent has to keep re-reading `get_welfare_report` to know whether the care investment crossed 65.

## What works

- `husbandry_task` is registered at `src/farmbench/tools/registry/animal-care.ts:208` and calls `recordCareTask(paid, herdId, rawTask, state.clock)` at `:262`. `recordCareTask` (`src/farmbench/engine/care.ts:269-332`) appends a bounded `CareTaskRecord`, stamps `lastFedDay` / `lastWaterCheckDay` / `lastBeddingDay` / `lastVetDay` / `lastInspectionDay` / `lastShearDay` (`:291-320`) and raises `healthPct` by the published `CARE_TASK_SPECS` delta (`:43-98,326-329`). [[lat.md/community-welfare#Animal care]]
- `careStatus` (`care.ts:213-258`) turns those ledger stamps into `healthPenaltyPerDay`, and `herdWelfare` converts it into `careScore = max(0, 10 - round(penalty*4))` when a ledger exists versus a flat 7 with no ledger (`src/farmbench/engine/livestock-welfare.ts:133-140`). Keeping feed/water fresh therefore raises the score by up to 3 points even before health improves.
- `healthPct` feeds `healthScore = round(clamp(healthPct)*0.2)` (`livestock-welfare.ts:110`), so the +0.5 healthDelta of feed/water and +1 of deworm/foot-trim/vaccinate (`care.ts:44-76`) genuinely lift the score. Litter bedding is worth more: `beddingScore` is 3 when bedding is over 7 days stale, 6 when never recorded, and 10 when fresh (`livestock-welfare.ts:113-121`), and `husbandry_task bedding` resets the stamp (`care.ts:302-304`).
- Space and housing also move: `spaceScore` ranges 0–25 from `head / HERD_HOUSING_CAPS[species]` (`livestock-welfare.ts:87-96`; cap table `src/farmbench/engine/livestock-constants.ts:7-15`) and `housingScore` is 20 for range versus 12 for confined (`livestock-welfare.ts:98-108`), selectable at purchase via `buy_livestock housing:'range'` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:827-829`). [[lat.md/livestock-systems#Housing and grazing]]
- The reference driver exercises this chain daily: it invokes `manage_livestock` feed and water (`src/farmbench/runner/scripted.ts:378-410`), whose handlers call `recordCareTask` (`registry-livestock.ts:494,1168`).

## What is broken or missing for an AI agent

- **No care-to-welfare preview.** `husbandry_task`'s result reports the paid task and herd, not the new score or the delta; only a follow-up `get_welfare_report` closes the loop (`animal-care.ts:208-262` vs `:498-533`). An agent optimising to 65 must pay, re-read, and repeat blindly.
- **The score is derived, not persisted.** `herdWelfare` is a pure function of current state (`livestock-welfare.ts:81-86`) and no tick writes a `welfareScore` field; `buildObservation` therefore cannot show trend, and `get_welfare_report` cannot say what a previous score was. [[lat.md/livestock-systems#Welfare and husbandry]]
- **Care effort can be undone silently by time.** `careStatus` penalises feed older than 1 day and water older than 1 day (`care.ts:221-228`), so a one-off care day decays before the next processor slot; nothing in `buildObservation` says "score will drop tomorrow" (`observe.ts:813-857`).
- **The housing lever is a purchase-time decision.** `buy_livestock` only accepts `housing` as `confined`/`range` (`registry-livestock-sales.ts:827-839`); there is no advertised retrofit tool, so an agent that buys confined stock cannot cheaply reach the 20-point range band later in the season.

## How to fix

- Return `{ welfareScoreBefore, welfareScoreAfter, bandBefore, bandAfter }` from `husbandry_task` (`animal-care.ts:262`) by calling `herdWelfare` on both sides of `recordCareTask`, and include the same fields in `manage_livestock` feed/water results.
- Persist a bounded per-herd welfare history seam (score, band, day) written by the livestock tick (`src/farmbench/engine/livestock.ts#createLivestockSystem:310-`) and surface it in `Observation.herds` (`observe.ts:193-210`) with a `scoreTrend`.
- Add a care-due alert with `enablingTool: 'husbandry_task'` and the exact task name when `careStatus(...).healthPenaltyPerDay > 0` or `lastBeddingDays > 7`, so decay is visible before settlement.
- Add a `retrofit_housing` action that changes `herd.housing`/`housingId` with a posted cost, validated by `checkHousingCapacity` (`registry-livestock-sales.ts:849-876`), so the range band is reachable mid-season.

## Evidence

Source-verified: `animal-care.ts:208-262,498-533`; `care.ts:43-98,213-258,269-332`; `livestock-welfare.ts:81-140`; `livestock-constants.ts:7-15`; `registry-livestock-sales.ts:827-876`; `registry-livestock.ts:494,1168`; `scripted.ts:378-410`; `observe.ts:193-210,813-857`. Runtime probe unavailable (environment/dispatcher failure, folder README F-11).
