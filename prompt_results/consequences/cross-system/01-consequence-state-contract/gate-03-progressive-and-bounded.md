# Gate 3 — Progressive and bounded

| Trace element | Value |
|---|---|
| Public tool/action and schema | Omission paths (`manage_livestock`, no `end_day` care, wet storage, skipped cover termination) |
| Registration/availability predicate | Same as gate 1 |
| Handler | Handlers only record the action; progression is derived in engine systems |
| Engine mutation | `agronomy.ts` advances `weedSeedbank` (`soil.ts#advanceWeedSeedbank`), decays `herbicideCarryover` (`#decayHerbicideCarryover`), decays `compaction`/`sprayDamage`; `livestock-tick.ts` accrues health debt; `settleMortality` applies bounded mortality |
| Scheduler/Night caller | `agronomy` system per tick; `livestock` system; `markets`/`drying` Night shrink |
| Persisted state | `FieldState.compaction` (0..1), `deepCompaction` (0..1), `sprayDamage` (0..0.5), `weedSeedbank` (0..1), `herbicideCarryover` (0..1); `InventoryLotState.wetHoldingHours` (non-negative finite); `HerdState.healthPct` |
| Observation/alert | Severity bands surfaced by observation views; thresholds carried in alert text |
| Recovery action | Bounded correction (drying, tillage, treatment) with residual retained |
| Buyer/disposal gate | Grade computed from persisted values (`effectiveGradeForLot`) |
| Ledger/NAV settlement | Integer cents; `assertSafeInteger` on money; inventory/head NAV reflects damage |
| Exact source symbol(s) | `soil-grading.ts#compactionUplift`, `soil.ts#advanceWeedSeedbank`, `soil.ts#decayHerbicideCarryover`, `livestock-tick-helpers.ts#settleMortality` |
| Evidence class | source-verified |

**Gate verdict: Partially functional.** Clocks worsen with exposure and the
writers clamp their outputs to published bands; `assertFieldChemicalState` and
`assertStorageAssignments` reject out-of-band `weedSeedbank`, `herbicideCarryover`
and wet-holding clock values. However `FieldState.compaction`,
`FieldState.deepCompaction`, `FieldState.sprayDamage` and
`FieldState.phosphorusStratification` are **not** validated by
`assertStateInvariants` (F-03), so the bound is writer-enforced only, not
invariant-enforced. No instant reset exists on the normal path (drying clears
the wet clock only after reaching catalog safe moisture via `clearWetClockIfDry`,
F-04).
