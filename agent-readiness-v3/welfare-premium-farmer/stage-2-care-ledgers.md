# Stage 2 — Care ledgers (task specs, duty coverage, neglect detection and recovery)

## Intended behavior (lat.md)

`lat.md/community-welfare.md#Animal care` says `CARE_TASK_SPECS` defines tasks and intervals, `daysSinceFed` and related helpers measure gaps, care ledgers feed welfare scoring and livestock health, `careDutyCoverage` maps tasks to lifecycle duties, and `herdIsNeglected` flags a ledger below the duty bar. `lat.md/livestock.md#Herds` says `get_herd_status` publishes those care ages and neglect reasons.

## What works now

- `husbandry_task` is **exposed, reachable, functional**. Registered at `src/farmbench/tools/registry/animal-care.ts:197` (phase `M/A/E`, available once a herd exists), it validates the task against `CARE_TASK_SPECS`, posts the published cost, calls `recordCareTask`, and returns the updated care view. `CARE_TASK_SPECS` (`src/farmbench/engine/care.ts:43`) publishes hours, cost, healthDelta and dutyId for feed/water/bedding/clean/vaccinate/deworm/foot_trim/shear/inspect/vet/dispose.
- Real ledger mutation and welfare movement verified with seed 1: after `feed`, `water`, `bedding`, `inspect` on range sheep `H-002`, `get_welfare_report(herdId)` returned `careScore 10, beddingScore 10, score 94, band excellent, premiumMultiplier 1.066`. On the opening layer `H-001`, the same stamps moved `careScore 7 -> 10` and score `69 -> 72`.
- Neglect detection works as a **ledger-staleness** signal: `careStatus` (`care.ts:213`) accumulates `healthPenaltyPerDay` for feed gaps >1 day, water gaps >1 day, bedding >7 days, vet >7 days with low health, inspection >14 days, and sets `neglected` when that penalty is >0 (`care.ts:248`); `herdIsNeglected` (`:255`) is its boolean form. The Age helpers (`daysSinceFed` `:141`, `daysSinceWater` `:146`, `daysSinceBedding` `:158`, etc.) are pure and correct over the year/day ordinal (`clockOrdinal` `:124`).
- Recovery is real: re-stamping tasks clears `reasons` and `neglected` and restores `careScore` to 10 (probe above).

## What is broken / missing now

- **Ledger tasks do not sustain the health component of welfare (WP-02, High).** `recordCareTask` (`care.ts:263`) only writes the timestamp fields and applies `spec.healthDelta` (feed/water/bedding are +0.5 health each). It does **not** add `feedReserveKg`/`waterReserveL`. Actual feed reserves are added only by `manage_livestock action=feed`, whose handler credits `feedReserveKg` from an inventory lot (`src/farmbench/tools/livestock/registry-livestock.ts:444`) and water via the water action (`:1126`). Meanwhile the Night herd update subtracts 2.5 health/day when `starved` and adds only 0.25/day otherwise (`src/farmbench/engine/livestock.ts:247-249`), and mortality follows. Seed-1 probe: leaving the opening layer herd unattended for three days took `healthPct 95.5 -> 46` and head `60 -> 26`; `get_welfare_report` showed `healthScore 20 -> 9` and score `80 -> 69` with issue `low health`, yet `careStatus.neglected` stayed `false` because no ledger existed to go stale.
- **`neglected` is not a starvation signal.** `careStatus` only reads stamps; a herd with no ledger is `neglected: false` (`care.ts:242,248`), and a herd whose ledger was stamped today is likewise clear even if its reserves are empty. The agent following the documented "keep care ledgers current" advice will still lose the 20-point health welfare component and head count.
- **`careDutyCoverage` is dead (WP-05, Medium).** Defined at `care.ts:349` and cited in `lat.md/community-welfare.md#Animal care`, it has no caller in `src/` and no tool. `CARE_TASK_SPECS.dutyId` is set for only `vaccinate`/`vet` (`health-withdrawal`) and `inspect` (`milk`); feed/water/bedding/clean/shear have no duty mapping, so even the published helper would cover a thin slice of husbandry.
- **No published intervals in the task spec.** `CARE_TASK_SPECS` carries `hours`, `costCents`, `healthDelta`, `dutyId` but no `intervalDays`. The agent derives intervals only from `careStatus` penalty thresholds (>1 day feed/water, >7 bedding), which are not advertised by `get_welfare_report` or `get_herd_status` beyond the `due` reasons.

## Exact fixes

1. Make `husbandry_task feed/water` draw from inventory into `feedReserveKg`/`waterReserveL` by reusing the existing `manage_livestock` feed/water handlers, or have `recordCareTask` call the reserve-credit helpers. This aligns the documented care action with the health source that actually drives `welfareScore`.
2. Add a reserve-aware reason to `careStatus` (e.g. `feedReserveKg === 0` or `waterReserveL === 0` produces `reasons: ['feed-empty']` and `neglected: true`) so the flag reflects welfare reality, not just stamp recency. Include ledger-free herds in the `observe.ts:789` filter (stage 1).
3. Wire `careDutyCoverage` into `get_welfare_report` and widen `CARE_TASK_SPECS.dutyId` coverage to feed/water/bedding/shear so the duty map is meaningful and agent-visible.
4. Publish `intervalDays` per task in `CARE_TASK_SPECS` (or in `get_herd_status`) so an agent can schedule care before penalties accrue rather than discovering them reactively.
