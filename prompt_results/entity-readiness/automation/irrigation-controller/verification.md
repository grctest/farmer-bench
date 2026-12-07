# Verification - irrigation controller

## Method

Source-first audit of the current tree. Verified in this session:

- Profile: 1,200,000c / 90,000c / 2 kW / 0.5 h saved / 0.25 h hands / min 40 acres / `needsPivot` / rule `irrigation_timer` (`src/farmbench/engine/automation-profiles.ts`).
- Timer branch (`src/farmbench/engine/automation.ts`): threshold `triggerPct ?? 40` against `(1 - waterStress(soil)) * 100`; stale order auto-cancel; `powerAvailable` check; duplicate guard; order with `effectData.mm = amount ?? 6`; activation gated by `autoActivateIrrigationEnabled(runConfig)`, controller, power/backup and a free qualified operator.
- `autoActivateIrrigationEnabled` is true only when the config flag is explicitly true (`run-config.ts:338-342`).
- `autoIrrigationTuning` adds `AUTO_IRRIGATION_UNIFORMITY_GAIN = 2` to `pivotUniformityPct`, capped at 100, `AUTOMATION_NO_PIVOT` when no pivot (`automation-effects.ts:369-420`).
- Shared purchase gates, wear/service, load and observation.

## Not verified

- Any runtime execution or economic outcome (no probe).
- Field-water delivery on order completion (the irrigation operation is downstream and was not traced this session).
- Asset resale.
- The session filesystem intermittently returned I/O errors; retries succeeded where results are cited.
