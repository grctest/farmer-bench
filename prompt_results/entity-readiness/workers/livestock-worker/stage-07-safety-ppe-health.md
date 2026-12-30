# Stage 07 — Safety, PPE and health

Prompt section 3.7: can `rollInjury` injure the worker and does `workerAvailable` gate out
injured workers, are biosecurity and PPE gates for vaccinate/dispose/vet real, does injury on
a muster day leave duties recoverable, and does `night_work` exposure interact with fatigue?

## Evidence matrix

| Check | Source behaviour | Symbol | Evidence |
|---|---|---|---|
| Injury roll | `rollInjury` (Night only): requires ≥6 worked hours and no existing injury/illness; an ergonomic strain draw always applies; a ≥8h incident draw uses `safetyIncidentRate(certified, base, fatigue, ppeFactor) × heatFactor`; serious if not safety-certified and fatigue > 60 | `labor-system.ts#rollInjury` (~246) | source-verified |
| Injury availability | `workerAvailable` requires `injury === undefined`; the labor build/hours paths zero worked hours for injured/ill hands; conviction notice `WORKER_INJURY` is emitted | `labor.ts#workerAvailable`, `labor-system.ts` (~840–880) | source-verified |
| Injury recovery | Night decrements `daysRemaining`; at 0 clears the injury | `labor-system.ts` (~750) | source-verified |
| Comp claim | an injury pushes a `compClaims` entry with the daily wage (`hourlyWageCents × shiftHours`), lost days and `workersCompCovered`; Night prices `workersCompClaimCents` and posts an `insurance`/`cash` debit | `labor-system.ts` (~1035–1075) | source-verified |
| PPE factor | `ppeStatus(state).factor` feeds the injury rate; `ppeStocked`/`ppeFactor` are published in crew readiness | `labor-system.ts` (~263), `observe.ts#CrewReadinessObservation` | source-verified |
| Biosecurity / PPE gate for care | **absent**: `husbandry_task` and the standing-duty path apply no PPE gate and no biosecurity gate for vaccinate/dispose/vet; the only PPE refusal in the labour/care code is the flower-cut `cut_gloves` gate | `labor.ts#postFlowerCutLabour`, `tools/registry/animal-care.ts#animalCareToolEntries` | source-verified |
| Certification gate for care | herd-health programme requires `vet_assistant` for `vaccinate`/`preg_check`; routine-husbandry requires `livestock_safety` or `stockperson`; the standing-duty `careTaskBlocker` requires neither | `herd-health-programme.ts` (~243), `routine-husbandry.ts#stockOperatorQualified`, `workforce.ts#careTaskBlocker` | source-verified |
| Night exposure ↔ fatigue | assignment increments `nightWorkExposure`; the next Night pass adds `exposure * 5` fatigue, then applies the 12-point recovery (clamped 0..100); `nightWorkRecoveryDays` decrements and clears after one night | `labor-system.ts#nightFatigueAfterRecovery`, `~959–990` | source-verified |
| Injury on a muster day | an injured hand fails `careTaskBlocker` (`OPERATOR_EXHAUSTED`); the unperformed duty records `DUTY_UNAVAILABLE` and a `no_show` completion, leaving the animals' care ledger to accrue the forced-offence penalty. The duty remains on the roster and is retried next interval | `workforce.ts#advanceStandingDuties` (~850–880) | source-verified |

## Notes

- The prompt asks whether "biosecurity and PPE gates for vaccinate/dispose/vet are real". They
  are not implemented on the livestock worker paths; `safety.ts` has no vaccine/disposal task
  and `ppeStatus` is only consumed by the injury rate and the flower-cut gate. This is part
  of LW-02.
- `rollInjury` is an internal (unexported) helper in `labor-system.ts`; it is reachable through
  `createLaborSystem`'s Night tick and is a full settlement authority (it drives the
  `WORKER_INJURY` notice and the comp claim).
- Injury on a muster-day duty leaves the duty on the roster and immediately recoverable: no
  completion is stamped and the next interval can retry; meanwhile the herd loses a day of
  care.

## Stage verdict

**Partially functional** (source-verified). Injury, availability, comp and night-fatigue are
real; the care-path PPE/biosecurity/certification gates are absent (LW-02).
