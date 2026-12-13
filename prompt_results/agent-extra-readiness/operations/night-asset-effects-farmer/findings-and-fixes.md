# Findings and fixes

Severity-ranked. Every finding cites a file/symbol pair with its live-caller chain. Runtime probes were not run in this batch (see [verification.md](verification.md)).

## Summary

| ID | Severity | Finding |
| --- | --- | --- |
| F1 | Low | `get_automation_status.backupCapacityKw` ignores the generator infrastructure factor |
| F2 | Low | Redundant power condition (`powerAvailable` checked twice) |
| F3 | Low | Notice-only night effects still consume a wear point |
| F4 | Low | Flat wear rate and optimistic service deadline; no wear history |

Counts: Critical 0, High 0, Medium 0, Low 4.

---

## F1 - Backup capacity readout can exceed the power gate (Low)

**Evidence.** `get_automation_status` reports `backupCapacityKw: power?.generatorKw ?? 0` and `loadWithinBackup: automationLoadWithinBackup(state)` (`src/farmbench/tools/registry/operations.ts:820-822`). The gate is `powerAvailable` (`src/farmbench/engine/power-system.ts:236-245`), which multiplies by `generatorInfrastructureFactor(state)` (`:236-244`, factor `0` when a generator infrastructure asset failed, `:124-135`).

**Impact.** With failed generator infrastructure the status shows full kW while the gate refuses power; the agent sees contradictory numbers.

**Fix.** Report `generatorKw * generatorInfrastructureFactor(state)` (or both raw and derated) beside `available`.

## F2 - Redundant power condition (Low)

**Evidence.** Every Night branch tests `!powerAvailable(next) || !automationLoadWithinBackup(next)` (`src/farmbench/engine/automation.ts:713`, `:767`) and `powerAvailable(next) && automationLoadWithinBackup(next)` (`:525`, `:655-656`), but `automationLoadWithinBackup` is exactly `powerAvailable` (`automation-assets.ts:296-298`).

**Impact.** None today; the double check suggests two gates where there is one and could mask an intended backup-sizing check.

**Fix.** Keep one call, or make `automationLoadWithinBackup` compare load to derated capacity explicitly.

## F3 - Notice-only effects wear the asset (Low)

**Evidence.** `AUTOMATION_ASSET_EFFECTS` labels the security camera and generator transfer as `notice_only` (`automation-assets.ts:734-748`), yet `didWork` treats a powered camera note or an outage standby note as work and charges wear (`automation.ts:207-220`).

**Impact.** The asset loses condition for a state-free notice; the actual theft deterrence is read elsewhere from serviced, powered cameras (`operations.ts:825-828`). Defensible as a running cost, but the agent cannot see why wear was charged.

**Fix.** Either exclude `notice_only` kinds from wear, or include the wear reason in the execution log entry.

## F4 - Flat wear, optimistic deadline, no history (Low)

**Evidence.** `useAutomationAsset` always subtracts exactly 1 (`automation-assets.ts:249-272`) and profiles carry no wear rate (`automation-profiles.ts:65-172`). `serviceDueDay = day + max(0, conditionPct - 10)` assumes one night of work per day (`automation-assets.ts:668-710`), while unbound assets never execute (`automation.ts:749-760`). `lastAutomationNight` is overwritten every night (`automation.ts:812-821`).

**Impact.** Durability cannot be tuned per asset, the service deadline can be too late for an idle asset, and a past wear charge cannot be audited.

**Fix.** Add `wearPerNight` to the profile, compute the deadline from the asset's actual execution history (or label it as a worst-case bound), and retain a bounded multi-night log.
