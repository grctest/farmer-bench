# Gate 2 - Immediate and stateful

**Verdict: PASS**

- Evidence class: source-verified.
- Care: `src/farmbench/engine/care.ts#careStatus` derives last-fed/water/bedding/vet/inspection ages from the persisted ledger and returns `healthPenaltyPerDay`; `#herdIsNeglected` is `neglected`. The writer is `#recordCareTask`, which stamps `yearIndex`/`day`/`phase` records and the last-done fields.
- Reserves/mortality: `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` settles integer head loss and mortality debt (committed-artifact, `lat.md/livestock.md`).
- Milking: `HerdState.missedMilkings` (state) and `src/farmbench/engine/dairy-operations.ts#missedMilkingFactor` (reader).
- Machinery: `#machineHoursUntilService` reads persisted `engineHours`/`lastServiceEngineHours`; `#applyMachineWear` writes condition and hours.
- Waste: `#advanceWasteNightTick` appends notices and ledger entries from persisted stamps.
- Every sampled omission changes persisted state, not only a notice.
