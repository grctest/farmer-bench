# 03 — Readiness in `Observation`

**Verdict: partially works — the row is live but collapses the schedule and does not name the chore task.**

## Contract

- `lat.md/tools.md#Observations` — `buildObservation` projects "a compact `readiness` view [that] reports each employed hand's role, skill, fatigue and certifications alongside per-herd care-due reasons".
- Prompt lens: the row should name the exact due chore, the day it is due, and the tool/capability needed (including alternatives when a capability is blocked).

## What `Observation` actually carries

`src/farmbench/engine/observe.ts`:

- `Observation.readiness` (L4748):
  `{ crew: readonly CrewReadinessObservation[]; herdCare: readonly HerdCareObservation[]; delegationPolicies?: ... }`.
- `HerdCareObservation` (L2820):
  `herdId`, `due`, `neglected`, `healthPenaltyPerDay`, `withdrawalTicks`, `disease`,
  `housingHeadroom`, `beddingAgeDays`, `dueDay`, `dueYearIndex`, `lastDone`,
  `overdueDays`, `daysUntilDue`, `enablingTool`, `blockedCapabilities`, `alternatives`.
- `herdCareWithDueDay` (L5264) computes the single due day using
  `CARE_DUE_INTERVAL_DAYS` (L5256): `{feed:1, water:1, bedding:7, vet:7, inspection:14}`.
  Reasons not in that table (`pen_cleaning_due`, `feed_reserve_empty`, `water_reserve_empty`) hit
  `due = Math.min(due, now)` (L5292-5295), i.e. due today, no lead time.
- Row inclusion filter (`observe-views.ts:7250`): a herd gets a row only when
  `careStatus(...).reasons.length > 0 || healthPct < 70 || feedReserveWater <= 0 || disease || treatments`.
- The row's only enabling tool is the constant `husbandry_task` (built at `observe-views.ts:7043`,
  attached at L7326).

## Runtime probe (`probes/probe-02-care-status-and-observation.seed1.out`)

For a herd with five due reasons on day 20:

| Expected per-reason due day | Actual in the row |
|---|---|
| feed → day 18 | not present |
| water → day 19 | not present |
| bedding → day 17 | not present |
| pen_cleaning overdue | not present |
| inspection → day 15 | `dueDay: 15`, `lastDone: {reason: "inspection"}` |

So the row exposes a **single minimum** and a single `lastDone`, and the `lastDone.reason` uses the
same non-task vocabulary (`inspection`, not `inspect`). `overdueDays`/`daysUntilDue` describe only
that one reason. For the reserve reasons the only due day is "today" (probe-02 day-1 row:
`dueDay: 1`, `overdueDays: 0`, `daysUntilDue: 0`).

## Per-reason detail is absent

The source proves there is no per-reason structure to carry: `HerdCareObservation.due` is
`readonly string[]` and there is no `reasons: [{reason, dueDay, task}]` variant. `CARE_DUE_INTERVAL_DAYS`
exists only inside the private `herdCareWithDueDay` helper, so the agent has no way to reconstruct
what was collapsed.

## Findings

- **F1 (High)** — `due` values are reason codes, not `husbandry_task` task ids.
- **F2 (High)** — per-reason due days are collapsed to one `dueDay`; `dueYearIndex`/`lastDone`
  describe one reason only.
- **F3 (High)** — `blockedCapabilities` / `alternatives` are declared on the row and never written.
- **F9 (Low)** — a row can exist with `due: []` (health < 70 / disease / treatment path) without
  stating why the row is present.
