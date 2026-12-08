# Findings and fixes: cold-chain vaccine farmer

Ranked by severity. No finding is invented; each cites source.

## CCV-1 (Medium, source-verified) — Ineffective vaccination is recorded and reported as coverage

- **File/symbol:** `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic` (`270-288`, `333-355`), `#healthProgrammeCoverage` (`488-499`), `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries` (`get_herd_health_status`, `156-161`).
- **Why:** The cold-chain roll decides whether `vaccinateHerd` is called, but the task record is set `status: 'complete'` with `result` from an unrelated draw (`draw < 0.85 ? 1 : 0`). `get_herd_health_status` returns that record and a coverage percentage that counts it, and never returns `vaccineEfficacy`, `vaccineEffective` or `herd.vaccinations`. An agent can see "complete / result 1 / coverage 100" after a failed cold-chain roll that wrote no vaccination.
- **Exact fix:** Persist the cold-chain outcome on `HealthTaskRecord` (e.g. `vaccineEffective?: boolean; vaccineEfficacy?: number`) and set `status` to a distinct value (or `result` to the efficacy-scaled value) when the roll fails. Surface `vaccineEfficacy`, `vaccineEffective` and the live `vaccinations` count in `get_herd_health_status`, and exclude ineffective vaccinations from `healthProgrammeCoverage`.
- **Positive regression:** An outage long enough to push efficacy below the roll leaves no vaccination record, the task is not counted as coverage, and status shows the degraded efficacy.
- **Negative regression:** A fully effective vaccination still writes one record, counts once in coverage, and status shows full efficacy.
- **Re-verified:** still true. The task record is stamped `status: 'complete'` with the independent `draw < 0.85 ? 1 : 0` result at `herd-health-programme.ts:269-281`, the cold-chain roll and `vaccinateHerd` guard are at `:333-355`, `healthProgrammeCoverage` counts complete-in-date tasks at `:488-499`, and `get_herd_health_status` still returns only `tasks`/`due`/`coveragePct` (`herd-health.ts:156-161`). `lat.md/livestock-systems.md:219` claims the status readout reads the same efficacy number - it does not. Additional no-record path: `vaccinateHerd` no-ops when the same pathogen was dosed within `VACCINATION_MIN_INTERVAL_DAYS` (`livestock-disease.ts:369-376`, constant `30` at `:79`), yet the task is still marked complete and the veterinary cost is still posted (`herd-health-programme.ts:364-380`). (source-verified)

## CCV-2 (Low, source-verified) — No recovery path for fridge excursions

- **File/symbol:** `src/farmbench/engine/herd-work.ts#checkVaccineFridge` (`577`), `HerdWorkState.fridgeExcursions` (`81`).
- **Why:** `fridgeExcursions` is only incremented; no code decrements or resets it, and no tool services or replaces the fridge/vaccine. At ten excursions efficacy is permanently zero for the rest of the run.
- **Exact fix:** Add a paid service/replace action (e.g. on `manage_herd_work`) that resets `fridgeExcursions` or replaces the vaccine lot, posting a cost, and expose it in `herdWorkAlerts` when efficacy is degraded.
- **Positive regression:** After servicing, a subsequent excursion count starts lower and efficacy recovers.
- **Negative regression:** Without servicing, efficacy stays monotone non-increasing.
- **Re-verified:** still true. `checkVaccineFridge` (`herd-work.ts:560-581`) only increments at `:577`; a grep of `fridgeExcursions` across `src/farmbench` finds the declaration (`:81`), the default (`:113`), that increment and the invariant bound (`invariants-extra.ts:952`) - no decrement or reset. `fridgeTempC` does return to target once power is back (`:568-570`), but the excursion count does not. (source-verified)

## CCV-3 (Low, source-verified) — Vaccination invariants are absent

- **File/symbol:** `src/farmbench/engine/state/invariants-extra.ts#assertHerdWorkState` (`949-955`); `src/farmbench/engine/state/herd-state.ts#HerdState` (`280-281`).
- **Why:** The herd-work invariant validates the fridge bounds but nothing validates `HerdState.vaccinations` (count, expiry ordering, efficacy range). Coverage is derived, so this cannot mint a free flag, but a malformed record list would go undetected until it is read.
- **Exact fix:** Add an invariant that each vaccination record has a known pathogen, `0 <= efficacy <= 1`, and expiry not before issue, and that the list is bounded to five.
- **Positive regression:** A valid record list passes.
- **Negative regression:** An injected record with `efficacy > 1` or expiry before issue fails validation.
- **Re-verified:** still true. `HerdState.vaccinations` is only declared (`herd-state.ts:280-281`); a grep of `vaccinations` under `src/farmbench/engine/state` finds no validator. `assertHerdWorkState` checks only fridge bounds (`invariants-extra.ts:949-955`). The write path already clamps efficacy (`boundedEfficacy`, `livestock-disease.ts:92-94,383`) and slices to five (`:387`), so this stays defense-in-depth. (source-verified)

## NEW-01 (Medium, source-verified) - Per-herd status returns farm-wide programme coverage

- **File/symbol:** `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries` (`get_herd_health_status`, `146-163`), `src/farmbench/engine/herd-health-programme.ts#healthProgrammeCoverage` (`488-499`).
- **Why:** `get_herd_health_status` is scoped to one `herdId` (it filters `due` by that herd), but `coveragePct` comes from `healthProgrammeCoverage(state)`, which loops over every herd. A herd with no completed tasks can therefore report 100% because a different herd is covered, inviting the agent to skip vaccination for an unprotected herd.
- **Exact fix:** add a per-herd coverage helper (same complete-and-in-date rule) and return it from `get_herd_health_status`; keep the farm-wide number as a separate `farmCoveragePct` field if it is still needed.
- **Positive regression:** two herds, one fully covered and one not - each herd's status shows its own coverage (100 and 0), and the farm figure is 50.
- **Negative regression:** a single-herd farm's `coveragePct` is unchanged.

## Enhancement pass summary

- Confirmed: CCV-1 (Medium), CCV-2 (Low), CCV-3 (Low).
- Corrected: none (CCV-1 scope extended with the 30-day no-op path and the `lat.md:219` mismatch).
- Invalidated: none.
- New: NEW-01 (Medium).
- Evidence classes: all source-verified; runtime not re-probed.
- Stale references located: `herdWorkAlerts` is `herd-work.ts:600-643` (fridge alert at `632-641`); the foundation status no longer exposes excursions - only `tools/registry/herd-work.ts:232-233` does - so `stage-cold-chain.md`'s `foundation.ts:362` citation was corrected in place.
