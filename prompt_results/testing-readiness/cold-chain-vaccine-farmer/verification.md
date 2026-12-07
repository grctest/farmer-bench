# Verification: cold-chain vaccine farmer

## Fixed setup

Seed 42, current ruleset (`realism_v1`, single mode), opening scenario "standard diversified farm", horizon 365 days (1,460 ticks). **Runtime: not re-probed.** No model provider, dispatcher probe or `lat` CLI was run. Verdicts rest on source and committed artifacts.

## What was verified

- `vaccineEfficacy` is `max(0, 1 - excursions*0.1)` from persisted state and reaches zero at ten excursions (`vaccine-efficacy.ts:6-9`).
- `advanceHerdWorkNight` is a live Night pass (`labor-system.ts:513`, `1135`) and reads `powerAvailable` (`power-system.ts:215-224`).
- Fridge warming and excursion counting (`herd-work.ts:560-581`), and the `>= 9 °C` threshold (`VACCINE_FRIDGE_EXCURSION_C`, `49`).
- A failed cold-chain roll writes no vaccination record (`herd-health-programme.ts:348-355`).
- Disease risk uses `vaccinationCoverageFor` derived from records (`livestock-disease.ts:97-123`, `220-245`).
- `get_herd_health_status` omits efficacy/effective/records (`herd-health.ts:156-161`).

## What was not verified

- No live run was executed, so exact excursion counts under a particular outage length are not measured; they are derived from `checkVaccineFridge` arithmetic (`+4 °C`/night, cap `20 °C`, start `4 °C`).
- The seeded cold-chain roll value for a specific herd/day is not computed; the finding is about record/readout truth, not one seed's outcome.

## Queries used

- `grep "advanceHerdWorkNight" src/farmbench` → `labor-system.ts:513`, definition.
- `grep "fridgeExcursions" src/farmbench` → increment only at `herd-work.ts:577`; invariant `invariants-extra.ts:952`.
- `grep "vaccinationCoverage|vaccinateHerd|vaccinationCoverageFor" src/farmbench` → disease consumers.
- `grep "run_herd_diagnostic|get_herd_health_status" src/farmbench` → registry and handler.

## Evidence summary

| Claim | Class |
|---|---|
| Efficacy decays from persisted excursions and reaches zero | source-verified |
| Night caller enforces the excursion threshold and power coupling | source-verified |
| Failed roll leaves no record | source-verified |
| Status readout hides cold-chain truth and counts ineffective doses | source-verified |
| Downstream disease hit moves NAV | source-verified |
