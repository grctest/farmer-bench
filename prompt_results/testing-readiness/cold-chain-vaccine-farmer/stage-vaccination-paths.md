# Stage: vaccination paths and the cold-chain roll

Design intent: `lat.md/livestock-systems.md#Preventive herd health` says a vaccination is written
only when its cold-chain roll falls below `vaccineEfficacy`, and
`lat.md/livestock-systems.md#Herd-work days#Vaccine efficacy after fridge excursions` says a
failed cold-chain roll leaves no vaccination record at all.

There are two agent-reachable vaccination writers, and they behave differently.

## Path A - `run_herd_diagnostic` (preventive programme)

Tool: `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries` entry
`run_herd_diagnostic` (order 94.2) -> `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic`.

Preconditions and rejection codes, in order:

| Guard | Code |
|---|---|
| herd id not found | `UNKNOWN_HERD` |
| kind not in `HEALTH_TASKS` | `UNKNOWN_TASK` |
| operator skill finite and >= 0.4 | `SKILL_TOO_LOW` |
| `vet_assistant` certification when a named worker's certifications are supplied | `CERT_REQUIRED` |
| task scheduled on `herd.healthProgramme` | `UNKNOWN_TASK` |
| task due (or `allowEarly: true`) | `TASK_NOT_DUE` (+ `nextDueDay`) |
| cash >= 2,500 cents | `INSUFFICIENT_FUNDS` |

Cold-chain roll (source-verified, `herd-health-programme.ts` lines 323-356):

```
if (kind === 'vaccinate') {
  efficacy = vaccineEfficacy(nextState)              // persisted fridge excursions
  coldChainRoll = uniform(seed, 'health.treatment', clock.day,
                          rngPhaseCoordinate(clock.yearIndex, 'night', 'vaccine', `${herdId}:vaccinate`), 0)
  effective = coldChainRoll < efficacy
  if (effective) updatedHerd = vaccinateHerd(updatedHerd, 'respiratory', clock, efficacy)
}
```

- `uniform` returns `[0,1)`, so at `efficacy = 0` no roll can pass: `roll < 0` is impossible.
- On success the herd gets a one-year record carrying the efficacy at administration
  (`src/farmbench/engine/livestock-disease.ts#vaccinateHerd`, bounded to five records, refused
  inside a 30-day same-pathogen interval).
- On failure **no record** is written. This part matches intent.

But the surrounding writes happen regardless of the cold-chain outcome (lines 275-402):

- the `HealthTaskRecord` is stamped `status: 'complete'`, `lastDoneYearIndex/Day = today`,
  `result = 0|1`;
- `recordCareTask(..., 'vaccinate', ...)` stamps the care ledger and applies the care spec's
  `healthDelta: 1` (`src/farmbench/engine/care.ts#CARE_TASK_SPECS`);
- a `HEALTH_DIAGNOSTIC` notice is appended (message carries only `result`, not the cold-chain
  verdict);
- the 2,500-cent veterinary/cash ledger pair is posted.

The tool returns `OK` with `data.vaccineEfficacy` and `data.vaccineEffective`. There is no
rejection code for a cold-chain failure; `vaccineEffective: false` is a successful call.

## Path B - `manage_livestock task=vaccinate` (direct care)

Tool: `src/farmbench/tools/registry/animal-care.ts` (`husbandry_task`/`manage_livestock`),
lines 596-628.

- Cold-chain roll: `uniform(seed, 'livestock', clock.day, 'vaccine:' + herdId + ':' + yearIndex, 0)`.
- `effective = roll < vaccineEfficacy(state)`; on success:
  `vaccinateHerd(candidate, pathogen, state.clock)` - **without** the efficacy argument.
- `src/farmbench/engine/livestock-disease.ts#vaccinateHerd` defaults `efficacy = 1`, so the stored
  record is worth a full `VACCINATION_COVERAGE_PER_DOSE * 1` of coverage even when the roll only
  passed because efficacy was, for example, 0.3.
- On failure no record is written, but the care task (+1 health) and the published fee still post.

## Verdict

- Failed roll -> no vaccination record: **PASS** on both paths (source-verified; runtime
  **not re-probed**).
- Failed roll -> no coverage flag: **FAIL** for the programme path; see
  `stage-diagnostic-and-coverage-readout.md`.
- Stored dose efficacy equals administered efficacy: **FAIL** on the direct-care path
  (`findings-and-fixes.md` F2).
