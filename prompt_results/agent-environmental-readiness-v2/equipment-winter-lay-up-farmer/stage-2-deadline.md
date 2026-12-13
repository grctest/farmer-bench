# Stage 2 - Deadline

Question: is the freeze threshold known early enough to act, and signalled?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- **A freeze predicate and countdown exist.** `isFreezingSeason(day, temperatureC)` (`src/farmbench/engine/machinery.ts:1589-1596`) prefers a temperature reading (below 2 C) and falls back to the calendar band `day <= 45 || day >= 330`; `daysUntilFreezingSeason(day)` returns the calendar countdown (`:1598-1602`).
- **The status reports it.** `get_machinery_status` publishes `freezing` and `freezingBasis` (`calendar` or `temperature`) per machine (`src/farmbench/tools/registry/machinery.ts:765-777`).
- **The lay-up tool previews the deadline.** `lay_up_machine` returns `daysUntilFreeze` in its result data (`machinery-logistics.ts:1650-1660,1785-1795`) and accepts `daysUntilFreeze`/`fuelLitres` arguments.

## What is broken or missing

1. **The lay-up deadline is calendar-only while cold damage is temperature-driven.** `applyMachineLayUp` calls `isFreezingSeason(clock.day)` with no temperature (`src/farmbench/engine/machinery-system.ts:2478-2479`), while `applyMachineColdExposure` resolves the day's temperature and passes it (`:2606-2620`). A sub-zero October night charges cold-soak to unstored machines while lay-up is inactive, and the tool's `daysUntilFreeze` is calendar-based and misleads (EWL-02).
2. **`daysUntilFreeze`/`fuelLitres` are declared but have no modelled effect.** The tool accepts them (schema at `machinery-logistics.ts:1576-1587`) but the handler reads neither (`:1588-1800`); they are silently ignored, unlike the ignored-arg echo policy used elsewhere.
3. **No advance warning.** Nothing alerts at `daysUntilFreezingSeason <= 7`; the agent must poll the status.

## Fixes

- Resolve the day's temperature once in the machinery Night pass and pass it to both `applyMachineLayUp` and `applyMachineColdExposure`; use the same basis in the tool preview or label it calendar-only (EWL-02).
- Echo `daysUntilFreeze`/`fuelLitres` in `ignoredArgs`, or implement them (e.g. fuel top-up at lay-up).
- Add a once-per-week pre-freeze advisory naming `lay_up_machine` and the days remaining.
