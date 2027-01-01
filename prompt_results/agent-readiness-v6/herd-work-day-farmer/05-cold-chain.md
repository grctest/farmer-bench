# 05 — Cold chain

**Post-remediation status (2026-12-31): Fully functional.** HWD-03 is
implemented and verified.

**Pre-remediation snapshot (2026-12-29): Partially functional.** `advanceHerdWorkNight` is a real Night
pass called from `createLaborSystem` on both hired-crew and owner-only farms; it
warms the fridge `4 °C` per night without `powerAvailable(state)` toward a 20 °C
cap and increments `fridgeExcursions` once temperature ≥ 9 °C;
`vaccineEfficacy = max(0, 1 - excursions*0.1)` is consumed by both vaccination
routes. There is **no `manage_fridge` action** and no way to recover efficacy —
the excursion counter never decays or resets (HWD-03).

Evidence snapshot: 2026-12-29, source-only. No runtime probe.

## Trace

| Trace field | Detail | Evidence |
|---|---|---|
| Fridge owner | `engine/herd-work.ts#checkVaccineFridge` (private) / `advanceHerdWorkNight` (exported) | `source-verified` |
| Target / excursion thresholds | `VACCINE_FRIDGE_TARGET_C = 4`, `VACCINE_FRIDGE_EXCURSION_C = 9` | `source-verified` |
| Night caller | `engine/labor-system.ts#runNightDomainPasses` calls `advanceHerdWorkNight(next, clock, seed)`; reached through `createLaborSystem` on the hired-crew path **and** the owner-only branch (no `state.labour`) | `source-verified` |
| Powered behaviour | `powerAvailable(state)` true → `temp = 4 + round(noise*2)` (≤ 6 °C, below excursion) — no excursion; a farm with no `extendedSystems.herdWork` seam and power is returned untouched (cold chain not materialised) | `source-verified` |
| Unpowered behaviour | `temp = min(20, current.fridgeTempC + 4)`; excursion if `temp >= 9`; `fridgeExcursions += 1` each night at/above 9 °C | `source-verified` |
| Power authority | `powerAvailable(state)` (`engine/power-system.ts`): `extendedSystems.power` absent ⇒ powered; `gridUp` ⇒ powered; else `generatorUsable && generatorKw * factor >= installedAutomationLoadKw` | `source-verified` |
| Recovery of power | `reportGridOutage` clears on the power tick; `repair_infrastructure_asset` / generator fuel restart are the public paths; `advanceHerdWorkNight` begins cooling again as soon as power returns (temp back to 4–6 °C) | `source-verified` |
| Efficacy | `engine/vaccine-efficacy.ts#vaccineEfficacy(state)` = `max(0, 1 - excursions*0.1)`; re-exported from `engine/herd-work.ts`; every consumer imports the same function | `source-verified` |
| Consumers | `engine/herd-health-programme.ts#runHealthDiagnostic` (vaccinate roll on `health.treatment`; effective only if roll < efficacy, else no vaccination record and `enablingTool` is `repair_infrastructure_asset` when dark or `manage_herd_work` when powered); `tools/registry/animal-care.ts` `husbandry_task task=vaccinate` (`uniform(seed,'livestock',day,'vaccine:<herd>:<year>')` < efficacy); `observe.ts` and `manage_herd_work status` readouts | `source-verified` |
| Observation / alert | `herdWorkAlerts` pushes `herdwork:fridge` (`severity: 'high'`, `enablingTool: 'manage_herd_work'`) while `fridgeTempC >= 9`; `fridgeTempC`/`fridgeExcursions`/`vaccineEfficacy` are on `observation.herdWork` and `get_herd_status.fridge` | `source-verified` |
| No `manage_fridge` | Not in `TOOL_REGISTRY` / `TOOL_RESULT_CODES`; grepping `tools/` for `fridge` finds only reads | `source-verified` |
| Invariants | `assertHerdWorkState`: `fridgeTempC` 0..40, `fridgeExcursions >= 0` | `source-verified` |
| Recovery gap | No writer ever decrements or clears `fridgeExcursions`; there is no action that restocks vaccine. After 10 ≥9 °C nights efficacy is permanently 0 for the rest of the run (HWD-03) | `source-verified` |

## How an agent would experience a cold-chain breach

1. A grid outage (`reportGridOutage` or the outage tick) sets `gridUp: false`.
2. Night 1 with no generator: `fridgeTempC` moves 4 → 8 (not yet an excursion);
   Night 2: 8 → 12 → **excursion #1**; Night 3: 16 → #2; Night 4: 20 → #3; the
   fridge pegs at 20 °C and adds one excursion every night until power returns.
3. `vaccineEfficacy` falls 0.1 per excursion; the `herdwork:fridge` high alert
   fires from the first excursion night.
4. Power is restored; the temperature returns to 4–6 °C the same night, but
   `fridgeExcursions` and the efficacy loss persist.
5. Vaccination rolls (`roll < efficacy`) become unlikely and eventually
   impossible; a failed roll writes no vaccination record, so the herd keeps 0
   coverage from that dose.

This is disclosed truth, but it is **not recoverable** (HWD-03).

## Three vaccination routes compared

| Route | Tool / schema | Cold-chain roll | Reads efficacy | Notes |
|---|---|---|---|---|
| `husbandry_task task=vaccinate` | `tools/registry/animal-care.ts` (`husbandry_task`), no `pathogen` default → `respiratory` | `uniform(seed,'livestock',day,'vaccine:<herd>:<year>',0)` | yes (`vaccineEfficacy(state)`) | charged care task; writes `vaccination` record on success |
| `run_herd_diagnostic kind=vaccinate` | `tools/registry/herd-health.ts` (order 94.2); a scheduled health task must exist and be due | `uniform(seed,'health.treatment',day,rngPhaseCoordinate(...'vaccine'...),0)` | yes | permission/certification gated; returns `vaccineEfficacy`, `vaccineEffective` and an `enablingTool` on failure |
| `manage_herd_work action=status` | read-only (order 116.1) | n/a | publishes `vaccineEfficacy` | no writable fridge action exists |

(These three are the only consumers that touch the cold chain; the appraisal in
`lat.md` "Preventive herd health" is otherwise unchanged.)

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Night caller exists on both labour paths | Yes (`createLaborSystem` → `runNightDomainPasses`) | `source-verified` |
| Fridge warms without power | Yes, +4 °C/night to 20 °C | `source-verified` |
| Excursion threshold and counter | Yes (9 °C) | `source-verified` |
| Efficacy formula bounded 0..1 | Yes | `source-verified` |
| Efficacy consumed by vaccination | Yes, both routes | `source-verified` |
| A failed roll leaves no coverage | Yes | `source-verified` |
| Power state provenance | `powerAvailable` reads persisted seam; no caller claim | `source-verified` |
| Agent can recover power | Yes (`repair_infrastructure_asset` / generator) | `source-verified` |
| Agent can recover vaccine efficacy | **No** (HWD-03) | `source-verified` |
| `manage_fridge` exists | No (confirmed by search) | `source-verified` |
| Runtime path exercised | Not probed | — |

## Findings

HWD-03 (Medium).
