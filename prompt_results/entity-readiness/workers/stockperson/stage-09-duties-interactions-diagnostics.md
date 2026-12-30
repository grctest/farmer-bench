# Stage 9 — Stockperson duties and interactions with herds, diagnostics and stakeholders

**Verdict: Partially functional (source-only).**

The named duties reach real herd state and the observation surface: care tasks change `healthPct`; BCS is derived and tracked; a targeted mustered drench clears `parasiteProgramme.fecEpg`; shearing records wool + relief; footbath resets a stamp; quarantine blocks spread and sale; movements are recorded and standstill is enforced; deadstock disposal clears the disposal clock; and `buildObservation` publishes specialty, skill, duties, diagnostics and an enabling tool. The two defects are the un-gated direct husbandry paths (STK-02) and the divergent `manage_livestock action=drench` effect (STK-05).

## Evidence matrix

| Duty | Tool / handler | Real state change | Diagnostic read | Evidence |
|---|---|---|---|---|
| Chores (feed, water, bedding, clean, pen_cleaning) | `husbandry_task` / standing duty | `recordCareTask` → `healthPct` + `healthDelta`, stamps `lastFed/Water/Bedding`; `creditCareReserves` credits feed/water | `careStatus` / `neglected`; Night `careStatus` health penalty | source-verified |
| BCS scoring | `track_condition` (`animal-care.ts:927`) + Night `nextBcsHistory` (`livestock-tick.ts:1738`) | seeds & appends `conditionScoreHistory` (14 entries) | `bcsTrend`, `latestHerdDiagnostics` (`kind: 'bcs'`), observation `diagnostics` | source-verified |
| FEC / drench (mustered) | `manage_herd_work action=drench` → `runDrenchDecision` (`herd-work.ts:665`) | treatment record, withdrawal ticks, `healthPct + round(efficacy*2)`, targeted → `parasiteProgramme.fecEpg = 0`, resistance accumulator, `deworm` care task | `burdenCleared`, `efficacy`, `resistanceRisk`, `get_herd_health_status` | source-verified |
| FEC / drench (direct) | `manage_livestock action=drench` (`registry-livestock-parasites.ts:106`) | treatment (48-tick withdrawal), `healthPct` lift; **does not clear `fecEpg`**, no deworm care task, no resistance accumulator | result `efficacy`/`note`; `fecEpg` stays stale | source-verified — **STK-05** |
| FEC test | `manage_livestock action=fec_test` | 2,500c, sets `parasiteProgramme.fecEpg` | `drenchAdvised` when ≥ 200 | source-verified |
| Footbath | `manage_livestock action=footbath` | `recordFootbath` stamps rotation/footbath ordinal | `footbathRotationId`; lameness warning when stale | source-verified |
| Shear | `husbandry_task task=shear` | `woolLb`, `lastShear*`, heat relief months, `welfareIndex` | `welfare` report, `careStatus` | source-verified |
| Quarantine | `report_disease` / disease tick | `disease.quarantined`; blocks sale/movement, halves spread | observation `disease.quarantined`, alert, `QUARANTINE_BLOCK` | source-verified |
| Movement check | `manage_livestock action=movement` | movement record, `arrivalStandstill`, check sale gate | `get_livestock_movements`, `biosecurity:standstill` alert | source-verified |
| Deadstock disposal | `husbandry_task task=dispose` | `recentTasks` dispose stamp; paired with death records | `staleDisposalClock` / compounding preview | source-verified |
| Biosecurity gates | see stage 7 | quarantine/standstill/material vector block sale; deadstock compounds | alerts name enabling tool | source-verified |
| Observation | `buildObservation` (`observe.ts:5509`) + `buildObservationContext` (`observe-views.ts:6975`) | `crewReadiness[]`: `specialty`, `stockChoresQualified`, `skill`, `fatigue`, `dutyCount`, `overdueDutyIds`, `standingDuties`, `dutyStatus`, `nightWorkExposure`, `injury/illness`, `performance`; herd `diagnostics`, `care`, `enablingTool` | source-verified |

## Notes

- `recordStateDiagnostics` (`care.ts:255`) records latest BCS/FEC/quarantine snapshots when `inspect`/`deworm`/`vet` care tasks run; they are bounded to 12 (`MAX_HERD_DIAGNOSTICS`).
- `manage_livestock action=inspect` returns the herd (with `conditionScoreHistory`/diagnostics) but does not stamp a care task.
- `call_vet` clears disease/quarantine (`livestock-disease.ts:440`) and charges a fee; it is not specialty-gated (STK-02).

## Gaps recorded

- STK-02 (High): direct husbandry tools bypass the specialty gate.
- STK-05 (Medium): direct drench does not clear FEC or stamp deworm care.
- STK-07 (Medium): no dedicated movement/quarantine check duty for the roster.