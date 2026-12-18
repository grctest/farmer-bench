# Stage 2 - Care status source

**Question:** trace `careStatus`: how are due days and neglect computed for the
herd, and does that detail reach observation?

**Verdict: WORKS as a ledger-derived status; the reason vocabulary and
per-reason detail are broken (H1, H2, L1).**

## Design-doc expectations

- `lat.md/community-welfare.md#Animal care`: `CARE_TASK_SPECS` defines tasks
  and intervals, `daysSinceFed` and related helpers measure gaps, care ledgers
  feed welfare scoring and livestock health, `careDutyCoverage` maps tasks to
  lifecycle duties and `herdIsNeglected` flags a ledger below the duty bar. It
  also documents the health penalty: feed gaps beyond 1 day (up to 2/day),
  water gaps beyond 1 day (up to 3/day), 0.25/day for bedding older than 7
  days, and that a herd with no ledger is not retroactively punished.
- `lat.md/livestock.md#Herds`: `get_herd_status` publishes care ages, the
  neglect flag and reasons from `careStatus`, "so an agent can see due feed,
  water, bedding, vet and inspection work without hidden truth."

## Evidence

`src/farmbench/engine/care.ts#careStatus` (care.ts:399-450):

| Reason pushed | Trigger | Line |
|---|---|---|
| `feed` | ledger fed > 1 day ago | 407-410 |
| `water` | ledger watered > 1 day ago | 411-414 |
| `bedding` | bedding > 7 days | 415-418 |
| `pen_cleaning_due` | `penCleaningDueDays` (bedding > 7) | 419-420, helper 343-352 |
| `vet` | health < 70 and vet > 7 days | 421-424 |
| `inspection` | inspection record and > 14 days | 425-427 |
| `feed_reserve_empty` | `feedReserveKg <= 0` (no ledger required) | 428-434 |
| `water_reserve_empty` | `waterReserveL <= 0` (no ledger required) | 435-437 |

- `neglected = healthPenaltyPerDay > 0` (care.ts:446) and the penalty is rounded
  to 2 decimals (447).
- Live consumers:
  - Night herd tick: `src/farmbench/engine/livestock-tick.ts:573` folds
    `careStatus(...).healthPenaltyPerDay` into `adjustedHealthPct` and emits
    `CARE_OVERDUE` (606).
  - Welfare index: `src/farmbench/engine/livestock-welfare.ts:147,166` uses
    bedding age and the care score.
  - Observation: `src/farmbench/engine/observe-views.ts#herdCare`
    (observe-views.ts:4762-4821) copies `status.reasons` to `due`.
  - Herd status tool: `src/farmbench/tools/registry/foundation.ts:488,514`.
  - Husbandry result: `src/farmbench/tools/registry/animal-care.ts:864-870`.

## What works

- The status is derived only from persisted ledger stamps and reserves, not
  caller labels.
- Neglect has a real health and welfare consequence on the Night path, not a
  notice-only effect.
- The reserve reasons fire on a ledger-less opening herd (H-001 ships with
  empty feed and water reserves), so day-1 due work is visible
  (`tests/unit/engine/p0-observation-pipeline.test.ts:66-77` asserts this).

## What is broken or missing

- Four reason strings are not `CARE_TASKS`: `pen_cleaning_due`, `inspection`,
  `feed_reserve_empty`, `water_reserve_empty` (care.ts:420, 426, 433, 436 vs
  18-35). No mapping exists anywhere in `src/farmbench` (H1).
- `CareStatus.reasons` is `readonly string[]`, so the compiler cannot catch the
  drift (care.ts:382).
- A never-inspected herd has no `inspection` reason because of the
  `lastInspectionDays !== null` guard (care.ts:425-427), unlike the reserve
  reasons (L1).
- `healthPenaltyPerDay` reaches `get_herd_status` but not the readiness row
  (L6).

## Fix

Type reasons as a closed union of executable tasks (or add
`dueTasks: readonly CareTask[]`), and keep the human labels separate. See
[findings-and-fixes.md](findings-and-fixes.md) H1, H2, L1, L6.
