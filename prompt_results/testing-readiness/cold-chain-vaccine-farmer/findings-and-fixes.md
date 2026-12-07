# Findings and fixes: cold-chain vaccine farmer

Ranked by severity. No finding is invented; each cites source.

## CCV-1 (Medium, source-verified) — Ineffective vaccination is recorded and reported as coverage

- **File/symbol:** `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic` (`270-288`, `333-355`), `#healthProgrammeCoverage` (`488-499`), `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries` (`get_herd_health_status`, `156-161`).
- **Why:** The cold-chain roll decides whether `vaccinateHerd` is called, but the task record is set `status: 'complete'` with `result` from an unrelated draw (`draw < 0.85 ? 1 : 0`). `get_herd_health_status` returns that record and a coverage percentage that counts it, and never returns `vaccineEfficacy`, `vaccineEffective` or `herd.vaccinations`. An agent can see "complete / result 1 / coverage 100" after a failed cold-chain roll that wrote no vaccination.
- **Exact fix:** Persist the cold-chain outcome on `HealthTaskRecord` (e.g. `vaccineEffective?: boolean; vaccineEfficacy?: number`) and set `status` to a distinct value (or `result` to the efficacy-scaled value) when the roll fails. Surface `vaccineEfficacy`, `vaccineEffective` and the live `vaccinations` count in `get_herd_health_status`, and exclude ineffective vaccinations from `healthProgrammeCoverage`.
- **Positive regression:** An outage long enough to push efficacy below the roll leaves no vaccination record, the task is not counted as coverage, and status shows the degraded efficacy.
- **Negative regression:** A fully effective vaccination still writes one record, counts once in coverage, and status shows full efficacy.

## CCV-2 (Low, source-verified) — No recovery path for fridge excursions

- **File/symbol:** `src/farmbench/engine/herd-work.ts#checkVaccineFridge` (`577`), `HerdWorkState.fridgeExcursions` (`81`).
- **Why:** `fridgeExcursions` is only incremented; no code decrements or resets it, and no tool services or replaces the fridge/vaccine. At ten excursions efficacy is permanently zero for the rest of the run.
- **Exact fix:** Add a paid service/replace action (e.g. on `manage_herd_work`) that resets `fridgeExcursions` or replaces the vaccine lot, posting a cost, and expose it in `herdWorkAlerts` when efficacy is degraded.
- **Positive regression:** After servicing, a subsequent excursion count starts lower and efficacy recovers.
- **Negative regression:** Without servicing, efficacy stays monotone non-increasing.

## CCV-3 (Low, source-verified) — Vaccination invariants are absent

- **File/symbol:** `src/farmbench/engine/state/invariants-extra.ts#assertHerdWorkState` (`949-955`); `src/farmbench/engine/state/herd-state.ts#HerdState` (`280-281`).
- **Why:** The herd-work invariant validates the fridge bounds but nothing validates `HerdState.vaccinations` (count, expiry ordering, efficacy range). Coverage is derived, so this cannot mint a free flag, but a malformed record list would go undetected until it is read.
- **Exact fix:** Add an invariant that each vaccination record has a known pathogen, `0 <= efficacy <= 1`, and expiry not before issue, and that the list is bounded to five.
- **Positive regression:** A valid record list passes.
- **Negative regression:** An injected record with `efficacy > 1` or expiry before issue fails validation.
