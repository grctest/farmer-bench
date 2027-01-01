# 05 — Cold chain

> Post-remediation (2026-12-31): implemented and verified — see [findings-and-fixes.md](findings-and-fixes.md#implementation-status). The stage text below is the pre-remediation audit snapshot.


**Stage status: Partially functional.** The Night fridge pass is live on both
the owner-only and hired-labour paths and genuinely warms an unpowered fridge
toward 20 °C, ratcheting `vaccineEfficacy` down. But the counter never recovers
and cannot be repaired (PHH-7), the first vaccination materialises a synthetic
ideal fridge (PHH-8), and the only alert's enabling tool has no fridge action.

Evidence snapshot: 2026-12-29, source-only. No runtime probe.

## Trace

| Trace field | Detail | Evidence |
|---|---|---|
| Night caller | `advanceHerdWorkNight(next, clock, seed)` in `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (line 579), invoked by `createLaborSystem` at `clock.phase === 'night'` on both the owner-only and hired-labour branches | `source-verified` |
| Engine mutation | `advanceHerdWorkNight` (line 840) → internal `checkVaccineFridge` | `source-verified` |
| First-use materialisation | `if (herdWork === undefined && powerAvailable(state)) return state;` — a powered farm with no seam gets no fridge; an outage creates the seam; a first vaccination copies `herdWorkFor(state)` into state **before** reading efficacy | `source-verified` |
| Warming model | powered: `temp = 4 + round(noise * 2)` (4–6 °C, `VACCINE_FRIDGE_TARGET_C = 4`); unpowered: `temp = min(20, current + 4)` | `source-verified` |
| Excursion threshold | `temp >= VACCINE_FRIDGE_EXCURSION_C` (`9`) ⇒ `fridgeExcursions += 1` (once per night, not once per episode) | `source-verified` |
| Efficacy | `vaccineEfficacy(state)` = `max(0, 1 - fridgeExcursions * 0.1)` (`src/farmbench/engine/vaccine-efficacy.ts`) | `source-verified` |
| Efficacy consumers | `runHealthDiagnostic` vaccination roll; `husbandry_task task=vaccinate` roll; both publish efficacy in the result | `source-verified` |
| Recovery | **None** — `fridgeExcursions` is only ever incremented (`herd-work.ts:833`); returning power resets temperature to 4–6 °C but not the count; `manage_herd_work` actions are `schedule|weigh|trim|hoof_trim|drench|status` (no repair/reset) | `source-verified` |
| Power authority | `powerAvailable` in `src/farmbench/engine/power-system.ts` — no power system ⇒ true; else `gridUp` or a serviceable generator matching the installed automation load | `source-verified` |
| Read surfaces | `get_herd_status` `fridge: { tempC, excursions }`; `get_observation` `herdWork: { fridgeTempC, fridgeExcursions, vaccineEfficacy, ... }`; `manage_herd_work action=status` | `source-verified` |
| Alert | `herdWorkAlerts` pushes `herdwork:fridge` (`severity: 'high'`, `enablingTool: 'manage_herd_work'`, `deadlineDay: clock.day`) only when the seam exists and temp ≥ 9 | `source-verified` |
| Persistence / invariants | `extendedSystems.herdWork`; `invariants-extra.ts` validates sessions, work-order links, `fridgeTempC` 0..40, `fridgeExcursions >= 0`, drench resistance 0..1 | `source-verified` |

## Outage walk-through (source arithmetic)

Starting from the default 4 °C (or a powered 4–6 °C):

| Outage night | Temp after pass | Excursion? | Cumulative excursions | Efficacy |
|---|---|---|---|---|
| 1 | 8 °C | no | 0 | 1.00 |
| 2 | 12 °C | yes | 1 | 0.90 |
| 3 | 16 °C | yes | 2 | 0.80 |
| 4 | 20 °C | yes | 3 | 0.70 |
| 5+ | 20 °C | yes (each night) | +1 / night | decays 0.1/night |

An eight-night outage reaches 10 excursions ⇒ efficacy 0 **permanently** for
the remainder of the run. Power returning the next morning restores the
temperature but not the counter.

## Effect of a failed roll

A vaccination whose cold-chain roll is ≥ efficacy writes **no** vaccination
record (so no partial coverage), still charges the diagnostic fee, sets the task
complete and returns `vaccineEffective: false` plus an `enablingTool` hint:
`manage_herd_work` when powered, `repair_infrastructure_asset` when dark. Both
hints are misleading in practice — `manage_herd_work` has no fridge action, and
`repair_infrastructure_asset` restores power but cannot clear the excursion
counter (PHH-7).

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Night pass wired | Yes — `createLaborSystem` → `runNightDomainPasses` (owner and labour paths) | `source-verified` |
| Outage warms fridge | Yes — +4 °C/night to a 20 °C cap | `source-verified` |
| Excursion threshold | Yes — 9 °C, per night | `source-verified` |
| Efficacy decay | Yes — 0.1 per excursion, floor 0 | `source-verified` |
| Recovery after power returns | **No** — counter is monotonic; no repair action | `source-verified` |
| First-use fridge materialised on vaccination | **Yes, as an ideal 4 °C / 0-excursion fridge** (PHH-8) | `source-verified` |
| Fridge visible to agent | Yes — `get_herd_status`, `get_observation`, `manage_herd_work status` | `source-verified` |
| Excursion alert enabling tool actionable | **No** — alert names `manage_herd_work`, which offers no fridge action | `source-verified` |

## Findings

PHH-7 (Medium), PHH-8 (Low).

