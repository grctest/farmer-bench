# 06 — Missing fidelity

## Question

Confirm removed records do not desync totals, counts or derived fields.

## Verdict

**Partial / broken on dependent slices.** Record omission itself works and the primary list counts (`fieldCount`, `workOrderCount`, `noticesShown`) reconcile, but derived slices keep ids of omitted records, the omission note under-reports, and static catalogues are thinned (F-02, F-04, F-05).

## Source check (`source-verified`)

`src/farmbench/runner/observability.ts#applyObservability` missing branch:

- `withoutRecord` removes 20 % of ids independently for `fields`, `herds`, `workOrders`, `notices`, `alerts` and `deadlines` (key `seed:level:missing:id`, stable across phases).
- Recomputes `fieldCount`, `workOrderCount`, `workOrderIds`, adds `noticesShown`.
- Filters `advisoryProjection.fieldIds/herdIds/forecastFieldIds`, `parlourCrew` and `readiness.herdCare` by the kept ids.
- **Does not** filter other dependent slices: `welfareCertification`, `speciesChoreView`, `v6`, `diversified.energyQuotes`, `weather.trafficabilityByFieldId`, alert `herdId` fields, etc.
- `omitted` is computed only from `fields`, `herds`, `workOrders` and `notices` — not `alerts` or `deadlines`.
- `noticeCount` remains the pre-omission count (the note explains this); `actionableNotices` and `noticesDropped` also remain unfiltered.

`lat.md/providers.md#Fidelity and perturbation` says `missing` drops records "from fields, herds, work orders and notices, then republishes corrected counts"; the code also drops `alerts` and `deadlines` and has a much wider `MISSING_RECORD_KEYS` set for read tools (including `inventory`, `lots`, `sensors`, `machines`, `contracts`, `loans`, `policies`, `listings`, `offers`, `tasks`, `events`).

## Runtime probes (`runtime-probed`, seed 1)

- **Count reconciliation (seed 1, day 2):** `fields` 1→1, `alerts` 18→12, `deadlines` 7→6; note text: `"0 record(s) are missing from this report at the 'missing' level."` — false (6 alerts + 1 deadline were omitted) → **F-04**.
- **Missing notice counts (seed 1, day 5):** `noticeCount = 29`, `notices.length = 23`, `noticesShown = 23`. The agent can see `noticeCount` 29 and only 23 records; this is disclosed in a note, but contradicts the docs' "republishes corrected counts" → **F-08**.
- **Dangling refs, field drop (seed 3, day 1):** `fields` drops `F-001` (`fieldCount: 0`), yet:
  - `diversified.energyQuotes[0].fieldId = "F-001"`
  - `diversified.energyQuotes[1].fieldId = "F-001"`
  - `weather.trafficabilityByFieldId["F-001"].fieldId = "F-001"`
  → **F-02**.
- **Dangling refs, herd drop (seed 9, day 1):** `herds` drops `H-001`, yet:
  - `welfareCertification.herds[0].herdId = "H-001"`
  - `speciesChoreView.chores[0..3].herdId = "H-001"`
  - `v6.procedure[0].herdId = "H-001"`
  - `alerts[12..14].herdId = "H-001"`
  → **F-02**.
- **Static catalogue thinning (seed 1, day 1):** `get_info_network`:
  - `catalogue.sensors` 5 → 4
  - `catalogue.events` 5 → 2
  → **F-05**.
- `get_observation` at missing is stable across phases for the same session (the omission key excludes clock/tick).

## What works

- `fields`, `herds`, `workOrders` and `notices` are omitted deterministically by per-id draw.
- `fieldCount`, `workOrderCount` and `workOrderIds` match the shown lists; `noticesShown` is published.
- `advisoryProjection`, `parlourCrew` and `readiness.herdCare` are pruned to kept ids.
- Missing-level `get_observation` is view-only and does not alter state.

## What is broken or missing

- **F-02 (High):** dependent slices and keyed maps retain references to omitted fields/herds; the agent is shown a contradiction (for example, a herd alert for a herd absent from `herds`).
- **F-04 (Medium):** the omission note says `0 record(s)` even when alerts/deadlines were dropped; `omitted` ignores those arrays.
- **F-05 (Medium):** static reference catalogues are thinned by the same 20 % draw as farm state; the agent can be told some sensor/event types do not exist.
- **F-08 (Low):** docs promise corrected counts; `noticeCount` remains pre-omission, while `noticesShown` is separate.

## Fixes

1. Build `keptFieldIds` / `keptHerdIds` as today and filter every dependent slice and keyed map: `welfareCertification.herds`, `speciesChoreView.chores`, `v6` rows, `diversified.energyQuotes`, `weather.trafficabilityByFieldId`, alert `herdId`/`data`, and any `affectedIds`.
2. Include `alerts` and `deadlines` (and any other omitted arrays) in `omitted`, or report separate counts (`alertsOmitted`, `deadlinesOmitted`).
3. Remove static catalogue containers (`catalogue`, `reference`, `guides`, `definitions`) from `MISSING_RECORD_KEYS`, or add them to `protectedKeys` in `applyAgentObservability`.
4. Either update `lat.md/providers.md` to describe `noticeCount` vs `noticesShown`, or recompute `noticeCount` and keep the pre-omission value under a different key.
