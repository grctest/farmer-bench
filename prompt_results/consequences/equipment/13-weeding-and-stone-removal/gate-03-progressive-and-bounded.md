# Gate 03 — Progressive and bounded

Escape/seedbank return, bruise dockage, compaction, wear and missed-window debt worsen
under explicit clamps with integer settlement.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Repeated skipped seasons compound seedbank; repeated stone exposure compounds damage odds | `src/farmbench/engine/soil.ts#projectWeedSeedbank`, `src/farmbench/engine/soil-grading.ts#stoneDamageProbability` |
| Registration/availability predicate | Service intervals and calibration windows bound neglect before hazard rises | `src/farmbench/engine/machinery.ts#machineHoursUntilService`, `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` |
| Handler | Physics helper bounds rate, burn and uplift per order | `src/farmbench/engine/crop-operations.ts#machinePhysicsForOrder` |
| Engine mutation | Stone 0..3 clamp; unit-interval invariants; grounded rate 0; integer cents | `src/farmbench/engine/scheduler/zone-commit.ts#stone_pick`, `src/farmbench/engine/machinery.ts#machineWorkRateFactor`, `src/farmbench/engine/machinery.ts#GROUNDED_CONDITION` (40) |
| Scheduler/Night caller | Tillage settlement and nightly wear accumulate boundedly | `src/farmbench/engine/tillage-policy.ts#tillagePolicySettlement`, `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Persisted state | Seedbank bands, dockage pct, compaction uplift, wear hours persist | `src/farmbench/engine/application-constraints.ts#weedStageFromSeedbank`, `src/farmbench/engine/soil-grading.ts#stoneBruiseDockagePct` |
| Observation/alert | Service-due, grounding-threshold and cold-exposure warnings escalate before stoppage | `src/farmbench/engine/observe-alerts.ts#MACHINE_GROUNDED`, `src/farmbench/engine/observe-alerts.ts#MACHINE_COLD_EXPOSURE` |
| Recovery action | Repair quotes and downtime bounded from full-condition basis | `src/farmbench/engine/machinery.ts#repairQuoteCents`, `src/farmbench/engine/machinery.ts#repairDowntimeDays` |
| Buyer/disposal gate | Rotation weed pressure haircuts value by persisted history (4 pct per unit) | `src/farmbench/engine/crop-quality.ts#rotationWeedPressure` |
| Ledger/NAV settlement | All postings integer cents; invariants assert bounds | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Prompt-cited anchors | `tillageFuelMultiplier` and `compactionYieldFactor` have no matching export; use verified `tillagePolicySettlement` / `compactionUplift` | MISSING — anchor names only (finding F-13-05) |

Verdict: Fully functional
Evidence class: source-verified
