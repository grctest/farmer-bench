# Stage 4 - Weather and thermal conditions: good and bad

**Verdict: partially functional.** Heat does reach intake, gain and mortality, and a 3-day heat-window alert exists - but the alert's day arithmetic throws at year end, and the brooder path (stage 2) is where a warm-vs-cold comparison really lives. Findings: **BR-16 (Critical), BR-01 (High, cross-referenced)**.

Run identity as in `README.md`; no run was executed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | Weather is exogenous; no tool needed. Thermal remediation: `manage_livestock action=shelter/microclimate`, `manage_water_ops`, trough heaters. |
| Reachable | pass | `runWx = weatherForRunDay(...)` is resolved once per livestock tick from seed, climate and day. |
| Executed | pass | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` calls `herdDiscipline` (heat factor) and `thermalReserveForHerd` (thermal mortality/health, heat factor), both using `src/farmbench/engine/livestock-ration.ts#heatIntakeFactor`. |
| Effective | pass | Intake slides from 32 C (`HEAT_BANDS.intakeOnsetC`) to the 0.35 floor at 38 C; humidity compounds it; airflow relieves; crowding and no water deepen it. The gain multiplier carries it, and `thermalMortality` reaches `settleMortality`. |
| Observable | partial | `domainObservationAlerts` raises `broiler:heat_window:<herd>` when a forecast within 3 days is >= 32 C, which is early enough to act - but on days 363-365 the probe reads day 366+ and fails with a harness-classified error (BR-16). |
| Settled | pass | Heat mortality settles through `settleMortality`; heat loss is published as `realizedLossCents` and `HERD_ATTRITION`; thermal factor is persisted on the herd (`thermalFactor`) for the next read. |
| Repeatable | pass | Thermal effects are deterministic per seed/day and re-derived each tick. |

## Trace

| Step | Exact source symbol | Evidence class | Detail |
|---|---|---|---|
| Tool/schema | `manage_livestock` actions `shelter`, `microclimate`; `manage_water_ops` | source-verified | `shelterKind` closed to open/windbreak/shelter/barn; airflow 0-24 h. |
| Availability | livestock domain active. | source-verified | - |
| Handler | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` (`shelter`/`microclimate`), `src/farmbench/engine/water-operations.ts#waterSystemStatus` for water. | source-verified | Paid changes post to repairs/cash. |
| Engine mutation | `thermalFactor`, `realizedLossCents`, `healthPct`, `head`, `waterQuality.frozenFraction` | source-verified | `thermalLoadMultiplier = 1/thermalFactor` raises mortality while heat lowers intake. |
| Scheduler/Night caller | livestock tick; heat notice `HERD_ATTRITION` | source-verified | `heatLossCents` is a Night-only notice. |
| Persisted state/invariants | `thermalFactor`, `tickMortalityDebt`, `healthPct` bounds | source-verified | `assertLivestock` bounds health and reserves. |
| Observation | `broiler:heat_window` alert; herd `welfare` and `nutrition` views | source-verified | Alert exists but BR-16 breaks it at year end. |
| Ledger/NAV | `livestockWriteOffEntries` for heat deaths; `realizedLossCents` is a readout, not a posting | source-verified | Book value falls with head. |

## Findings

- **BR-16 (Critical)** - heat-window probe reads day 366+ at year end and throws a HARNESS_ERROR.
- **BR-01 (High)** - the brooder chore's stamped temperature is treated as cold; see stage 2.

## Notes

- Thermal stress reaches the final carcass weight because gain is capped by the heat-scaled discipline multiplier and `avgWeightKg` is what `meatChickenGrade` and the processor payout read - so it is not cosmetic, subject to the caveat that the `1/thermalFactor` and `* thermalFactor` legs cancel in the gain multiplier and heat therefore acts on gain chiefly through `herdDiscipline.heatFactor`.
- Cold: wind chill below the danger band adds health penalty and mortality, mitigated by shelter/windbreak (`shelterThermalRelief`).
- Not re-probed: actual hot-spell outcomes.
