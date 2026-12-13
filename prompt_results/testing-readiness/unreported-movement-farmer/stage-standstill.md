# Stage: standstill order and duration

Design intent: `lat.md/livestock-systems.md#Disease and health` says
`src/farmbench/engine/livestock-reportable.ts#REPORTABLE_STANDSTILL_DAYS` is 30 and that
`orderStandstill` enforces the calibrated response; `lat.md/livestock-systems.md#Movement,
processing, and reportables` says the HPAI control zone is enforced only after a
`report_disease high_path_ai` order persists `controlZoneMiles`.

## Source chain (source-verified)

- Tool: `manage_livestock action=report_disease` -> `reportDiseaseFollowup`
  (`src/farmbench/tools/livestock/registry-livestock-followups.ts`).
  - HPAI requires a live matching outbreak on the herd or an `evidenceArtifactId`; otherwise
    `PRECONDITION_FAILED` (this blocks indemnity farming on a healthy herd).
  - `orderStandstill(herd, { pathogen, currentTick, ... })`.
  - Reportable caller args `standstillDays` (and `severity`, `milkHoldDays` for HPAI) are
    ignored and echoed in `ignoredArgs`.
- `src/farmbench/engine/livestock-reportable.ts#orderStandstill`:
  - non-notifiable pathogen -> `reportable: false`, no mutation.
  - reportable pathogens use `standstillDaysFor(pathogen)` = `REPORTABLE_STANDSTILL_DAYS` (30),
    or the calibrated ASF/PRRS trace-back lock days; `standstillDays` is caller-owned only for
    natural, non-reportable notifiable pathogens.
  - writes `disease = { pathogen, severity, daysRemaining: standstillDays, quarantined: true,
    controlZoneMiles?, standstillRadiusMiles? }`; HPAI poultry gets the calibrated 6.2-mile
    control zone; dairy HPAI also gets the milk hold.
- Duration: `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` decrements
  `daysRemaining` once per Night and removes the disease at `<= 0`, so the order holds for the
  full 30 nights unless something clears it.
- Lawful early exit: `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` (8,000c fee +
  vet script + cash) calls `clearHerdDisease`, which removes the whole disease object including
  `controlZoneMiles` and `quarantined`. This matches the documented "veterinary clearance is the
  only lawful break" in `migrateHerdHealthStamps`, but it does shorten the authoritative window.

## Observed state changes

- Herd gains a quarantined disease record with a 30-day (or calibrated) countdown and a control
  zone for HPAI poultry.
- `standstillStatus(herd)` reports `active: true`, `movementBlocked: true`, the pathogen and the
  published radius.
- A vet call clears the record for cash; no other caller path can clear it.

## Rejection codes

- `VALIDATION_ERROR` for a non-reportable pathogen or missing herd.
- `PRECONDITION_FAILED` for HPAI on a herd without a live matching outbreak or evidence artifact.
- `STANDSTILL_BLOCK`, `CONTROL_ZONE_BLOCK`, `QUARANTINE_BLOCK` at movement/sale gates while active.

## Verdict

- Caller `standstillDays` cannot shorten a reportable standstill: **PASS**.
- The 30-day window holds through the tick: **PASS** with the documented vet-clearance exception
  (recorded as F4, informational).
