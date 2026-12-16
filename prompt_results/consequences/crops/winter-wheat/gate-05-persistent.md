# Gate 5 — Persistent (winter_wheat)

Verdict: **Partial (source-derived; not re-probed).**

Survives:
- The `cropStand` and its `vernalizationHours` survive Day 365: rollover changes only the clock (`src/farmbench/engine/clock.ts#advancePhase`), and no code clears `cropStand` at rollover. This is the central persistence test and it passes by source inspection.
- The 730-day horizon requirement is published (`HARVEST_HORIZON_REQUIREMENTS`, `src/farmbench/engine/run-config.ts:96-98`).
- Seedbank, pathogen pressure, grain/straw lot condition and debts persist.

Does not survive as required:
- `UNHARVESTED_HISTORY_MARKERS` (`src/farmbench/engine/field-history.ts:689`) has no `winter_wheat` entry, so a mature unharvested wheat stand writes no carry-over marker and no successor fitness penalty, even though it blocks replanting via the existing-stand guard (`src/farmbench/tools/registry-work-order-planting.ts:793`).

Evidence: source-verified.
