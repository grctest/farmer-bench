# Stage 2 — Care status source

## Question

Trace `careStatus`: what due-day and neglect detail does it compute for the herd, and does that detail reach the agent's readiness view?

## Intended contract (docs)

`lat.md/community-welfare.md#Animal care` says care tasks are recorded, aged and checked against welfare expectations; `careDutyCoverage` maps tasks to lifecycle duties and `herdIsNeglected` flags a ledger below the duty bar. `lat.md/livestock.md#Herds` says `get_herd_status` publishes each herd's ledger-derived care ages, neglect flag and reasons from `careStatus`, so an agent can see due feed/water/bedding/vet/inspection work.

## What works

- `careStatus` (`src/farmbench/engine/care.ts:213-258`) computes `lastFedDays`, `lastWaterDays`, `lastBeddingDays`, `lastVetDays`, `lastInspectionDays`, `neglected`, `healthPenaltyPerDay`, and `reasons` from the ledger. Seed-1 due-day probe at day 17: `lastFedDays:16`, `lastWaterDays:16`, `lastInspectionDays:16`, `neglected:true`, `healthPenaltyPerDay:5`, reasons `[feed, water, inspection, feed_reserve_empty, water_reserve_empty]`.
- That full object is live on two paths: `get_herd_status` (`foundation.ts:246`) and the `husbandry_task` action result (`animal-care.ts:485-489`). It also feeds health economics (`src/farmbench/engine/livestock-tick.ts:947` consumes `healthPenaltyPerDay`) and welfare (`livestock-welfare.ts:114,133`), so neglect is not purely cosmetic in the engine.
- `careStatus.reasons` is the exact source of `HerdCareObservation.due` (probe `due_matches_care_reasons: true`).

## What is broken or missing for an AI agent

- **The day-valued fields never reach readiness.** `buildObservation` maps `careStatus` to `{due: [...status.reasons], neglected, ...}` (`observe.ts:824-855`) and discards `lastFedDays`/`lastWaterDays`/`lastInspectionDays`. Probe: engine and `get_herd_status.care` both have `lastFedDays:16`, while `readiness` has only `due` — `readiness_has_due_day_field: false`.
- **A fresh herd has no ledger, so no reasons at all.** `daysSince` returns `null` when the year/day stamp is absent (`care.ts:340-347`), and reasons are only pushed when the day value is non-null and past threshold (`care.ts:221-239`). Seed-1 stage-2 probe on a bought-but-never-serviced herd at day 10: `hasLedger:false`, `reasons:[]`, so `readiness.herdCare[0].due: []`. The 365-day driven run kept `hasLedger:false` for the whole year (Stage 8).
- `careDutyCoverage` (`care.ts:354-373`) — the published duty→task map — and `herdIsNeglected` (`care.ts:260-263`) have **no live production caller** (both appear only in `scripts/unused-exports-baseline.json` and their definitions). `lat.md/community-welfare.md#Animal care` cites them as if live.

## Fix

1. In `buildObservation` (`:824-855`), copy `lastFedDays`/`lastWaterDays`/`lastInspectionDays` into `HerdCareObservation` as `dueDay`/`overdueDays`.
2. Make `careStatus` emit a `care_ledger_empty` onboarding reason (and a `neverCared` flag) when `hasLedger === false`, so the first chore is discoverable.
3. Wire `careDutyCoverage()` into the readiness tool/arg mapping and `herdIsNeglected()` into the `buildObservation` filter, or remove them from `lat.md/community-welfare.md#Animal care`.

## Evidence citations

`src/farmbench/engine/care.ts#careStatus:213-258`, `#daysSince:340-347`, `#careDutyCoverage:354-373`, `#herdIsNeglected:260-263`; `src/farmbench/engine/observe.ts:824-855`; `src/farmbench/engine/livestock-tick.ts:947`; `scripts/unused-exports-baseline.json`; seed-1 probes `probe-due-day.ts` (`engine_careStatus`, `get_herd_status_care`, `readiness_herdCare`) and `probe.ts` (`direct_care`, `readiness_herdCare_entry`); `lat.md/community-welfare.md#Animal care`, `lat.md/livestock.md#Herds`.
