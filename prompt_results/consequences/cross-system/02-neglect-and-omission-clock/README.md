# Consequence audit 02 - neglect and omission clock

## Scope
What happens when a required chore, delayed pass, skipped harvest or missed milking is simply not done, and how neglect compounds across ticks, phases and years. A clock counts only when the missed action advances a persisted counter, changes settlement, and is observable before the loss is irreversible.

## Run identity
Seed `1`, `realism_v1`, canonical opening, observability `full`, livestock detail `individual`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 for multi-season neglect). Runtime **not re-probed**; no probe authorized; no tests/lint/typecheck/`lat check`/provider run.

## Evidence classes
**source-verified** from `src/farmbench/**` read this session; **committed-artifact** from `lat.md/`/`CHANGELOG.md`; **historical** prior audits only (none in this subcategory). No **runtime-probed** claims.

## Overall verdict: Partially functional
Most omission clocks are real persisted-state machines: care ages and neglect (`src/farmbench/engine/care.ts#careStatus`), missed milkings and tank temperature (`lat.md/livestock.md`, committed-artifact), machine service hours (`src/farmbench/engine/machinery.ts#machineHoursUntilService`), paused/overdue orders on absolute ordinals (`src/farmbench/engine/scheduler/carry-over.ts#pausedDays`), and deferred-upkeep debt (`src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual`). One omission clock silently stops at the year boundary (High), and one annual cap can under-accrue (Medium).

## Technical-support result
Sound in the sampled paths: no crash, unbounded integer or double-post found.

## Economic result
Partially sound: the waste-collection miss can go unpriced across a rollover.

## Coverage caveats
Sampled seams only; no runtime replay.
