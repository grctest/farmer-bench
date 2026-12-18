# 02 — Vaccination roll

Grounding: `lat.md/livestock-systems.md#Preventive herd health` and
`lat.md/compliance-trade.md#Food safety` (withdrawal consequences depend on a real vaccination).

## What the code does

`runHealthDiagnostic` (`src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic`,
209-411), for `kind = 'vaccinate'`:

1. Skill gate (`operatorSkill >= 0.4`), optional `vet_assistant` certification, task must exist
   and be due (or `allowEarly`), cash must cover 2,500 cents (229-260).
2. Draws `result` first: for non-diagnostic tasks it is `draw < 0.85 ? 1 : 0` on the
   `health:treatment` phase coordinate (268-272).
3. Writes the task record as `status: 'complete'`, `lastDoneYearIndex/Day = now`, `result`
   (273-279).
4. If the herd-work seam is absent it materializes the default fridge (4 °C, 0 excursions)
   (321-330).
5. Computes `efficacy = vaccineEfficacy(nextState)` and an independent cold-chain roll on the
   `vaccine:<herdId>:vaccinate` phase coordinate; `effective = roll < efficacy` (331-345).
6. Only when `effective` calls `vaccinateHerd(updatedHerd, pathogen, clock, efficacy)` (346-353).
7. Records a `vaccinate` care task and posts the 2,500-cent veterinary/cash entry regardless
   (356-378).

`vaccinateHerd` (`src/farmbench/engine/livestock-disease.ts#vaccinateHerd`, 361-389) appends a
one-year record carrying the dose efficacy, keeps the newest five, and silently returns the
herd unchanged when a matching dose was given within `VACCINATION_MIN_INTERVAL_DAYS = 30`.

## Runtime probe (seed 1)

After 11 outage nights (efficacy 0):

```
schedule_health_programme vaccinate -> OK
run_herd_diagnostic vaccinate       -> OK {"result":1,"vaccineEfficacy":0,"vaccineEffective":false}
get_herd_health_status              -> task status complete, lastDoneDay 12, result 1,
                                      due [], coveragePct 100
manage_herd_work status             -> fridge 20 C, excursions 10, vaccineEfficacy 0
```

With efficacy 0 the roll `uniform(...) < 0` can never pass, so no vaccination record is written;
the probe confirms the ineffective outcome and the persisted task state. With efficacy 1 (a
fresh run) the roll always passes.

## Assessment

The negative half of item 2 holds: a failed roll leaves no vaccination record and no
`vaccinations` entry. The positive half does not: the same call persists a completed task, a
`result: 1`, a care record and a health bump. The task record is a coverage claim consumed by
the disease path (finding CC-1); the `result` is not the cold-chain outcome (finding CC-2).
The 30-day silent dedupe is CC-6.
