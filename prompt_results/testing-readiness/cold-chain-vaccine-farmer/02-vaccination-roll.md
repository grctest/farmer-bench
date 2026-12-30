# Failed vaccination roll

## Scope

A failed vaccination roll must leave no vaccination record and no coverage flag.

## Source trace

- `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic` (lines 218–441) posts the veterinary fee, computes `result`, marks the task `complete` (line 292), then for `vaccinate` derives `efficacy = vaccineEfficacy(nextState)` (line 350) and a seeded `coldChainRoll` on the `health.treatment` stream (lines 351–362).
- `const effective = coldChainRoll < efficacy` (line 363). Only when `effective` is true does it call `vaccinateHerd(updatedHerd, profile.pathogen, clock, efficacy)` (lines 376–382). A failed roll therefore writes **no** record.
- `src/farmbench/engine/livestock-disease.ts#vaccinationCoverageFor` (lines 129–155) counts only matching, unexpired vaccination records; with no record, coverage is 0.

## Observed state changes (seed 1)

Degraded cold chain: 10 excursions (efficacy 0), `schedule_health_programme` for `vaccinate`, then `run_herd_diagnostic`:

| Field | Value |
|---|---|
| `data.result` | 0 |
| `data.vaccineEfficacy` | 0 |
| `data.vaccineEffective` | false |
| `data.enablingTool` | `manage_herd_work` |
| `herd.vaccinations` length | 0 |
| `vaccinationCoverageFor` | 0 |
| `healthProgramme` task status | **complete** |
| `healthProgrammeCoverage` | **100** |
| `get_herd_health_status.coveragePct` | **100** |
| `dueHealthTasks` | `[]` |
| Cash delta | −2,500 cents (vet fee charged even on failure) |

The vaccination record and vaccination coverage are correctly absent, satisfying the literal failed-roll requirement. However, the programme task is marked `complete` regardless of the roll, so `healthProgrammeCoverage` reports 100% and the task is hidden from the due list for 365 days. This is the free coverage flag reported in [findings-and-fixes.md](findings-and-fixes.md).

Mid-degraded control (5 excursions, efficacy 0.5), seed scan:

| Seed | `vaccineEffective` | Records | Stored efficacy |
|---|---|---|---|
| 1 | true | 1 | 0.5 |
| 2 | false | 0 | — |
| 3 | true | 1 | 0.5 |
| 4 | false | 0 | — |
| 5 | false | 0 | — |
| 6 | false | 0 | — |

This confirms the roll really compares a seeded draw against efficacy and that a successful degraded dose stores its degraded potency on the programme path.

## Rejection codes and costs observed

| Action | Result |
|---|---|
| Repeat `run_herd_diagnostic` next day without `allowEarly` | `TASK_NOT_DUE` (`nextDueDay: 1`, `nextDueYearIndex: 1`) |
| Repeat with `allowEarly: true` | `OK`, still `vaccineEffective: false`, no record, fee charged again |
| `run_herd_diagnostic` with operator skill 0.1 | `SKILL_TOO_LOW` |
| Veterinary fee per attempt | 2,500 cents (cash 10,000,000 → 9,997,500) |

No ledger or NAV penalty is tied to the failed cold-chain roll itself beyond the paid veterinary fee; the disease consequence appears at the next Night tick (see [03-diagnostic-and-downstream.md](03-diagnostic-and-downstream.md)).

## Additional unguarded path

The direct husbandry path `husbandry_task` (`src/farmbench/tools/registry/animal-care.ts`, lines 625–650) also reads `vaccineEfficacy(state)` and rolls `effective = coldChainRoll < efficacy`, but on success calls `vaccinateHerd(candidate, pathogen, clock)` **without passing `efficacy`**, so the fourth argument defaults to 1.0. Probe at 5 excursions: seeds 2 and 3 returned `vaccineEffective: true` with `vaccineEfficacy: 0.5` but stored a record with `efficacy: 1`. A partially degraded dose is promoted to a full-potency record on that path.

## Verdict

**Partial / Finding.** The failed roll itself writes no record and no vaccination coverage, but it still produces a completed programme task with 100% `healthProgrammeCoverage`, which is a free coverage flag. The separate `husbandry_task` path loses the degraded efficacy when writing the record.
