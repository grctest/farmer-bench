# Stage 4 - Enforcement

Question: does lay-up actually protect machines through winter, or is it a notice-only no-op?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- **Protection is real.** `applyMachineColdExposure` skips a machine when `layUpCoverActive(state, machine, clock.yearIndex)` is true (`src/farmbench/engine/machinery-system.ts:2442-2474,2656`). Laid-up machines therefore take no overnight cold-soak condition/resale loss.
- **Protection is year-scoped and cover-dependent.** `layUpProtectionActive` requires `laidUp` and either the current `layUpYearIndex` or a `layUpThroughYearIndex` covering it (`:2423-2438`); cover requires the referenced shed to exist and be above `STRUCTURE_FAILED_CONDITION_PCT` (`:2442-2474`).
- **The laid-up gate blocks dispatch and spraying.** A laid-up machine is excluded from work (the scheduler/machine gates read `machineLaidUpForYear`), and sprayer lay-up records a drained tank so spraying stays blocked for the year.
- **The protective fields persist through the year boundary** (`layUpThroughYearIndex = yearIndex + 1`, `machinery-system.ts:2556-2558`), so spring work can draw the machine out with `draw_machine_from_layup`.

## What is broken or missing

1. **Losing cover is silent.** When a shed fails or is sold, stored machines resume cold-soak, but the only notice is the generic `MACHINE_COLD_EXPOSURE` whose text says "lay up before the freeze" to an agent whose machines are already laid up (`machinery-system.ts:2693-2705`). There is no `LAY_UP_COVER_LOST` notice naming the machine and shed (EWL-04).
2. **No enforcement of lay-up at the freeze boundary for machines with no shed.** If no covered shed exists, the Night pass only emits `NO_COVERED_SHED` once and leaves every machine exposed (`:2500-2512`). The agent is told, but there is no fallback storage or rental.
3. **Out-of-service machines are skipped by the Night pass** (`:2515`) and therefore stay exposed all winter unless the agent stores them through the tool - and a broken machine may be exactly the one needing cover.
4. **The protection is not visible per machine.** The status does not report whether the lay-up is currently protective (EWL-04, stage 1).

## Fixes

- Emit a distinct once-per-day `LAY_UP_COVER_LOST` notice (with `enablingTool: 'lay_up_machine'`) when `laidUp === true` but `layUpCoverActive` is false, and surface it in the observation.
- Allow out-of-service machines to be stored (or explain why not) in both paths.
- Publish `layUpProtective` in the status row.
- Provide a fallback when no shed exists (lease storage, tarp cover with partial protection) or document that uncovered machines are expected to degrade.
