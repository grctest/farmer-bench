# Gate 5 - Persistent

**Verdict: PASS**

- Evidence class: source-verified.
- Unsound grades, holds, waste markers, claim keys, standing and liabilities live in canonical state and survive snapshots/replay (`src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`/`#parseSnapshotRow`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`).
- Donation history survives the daily reset: `src/farmbench/engine/community.ts#resetFoodBankIntake` keeps `donations` and `donationStandingPoints` while restoring capacity (verified in source).
- Insurance claim keys are year-keyed (`#preventedPlantingClaimKey`, `#preventedPlantingPaidKey`), so a paid claim cannot repeat.
- Waste liability stamp is year-keyed and persists (`programsState.applications`).
- No day-365 clearing of unsound state was found.
