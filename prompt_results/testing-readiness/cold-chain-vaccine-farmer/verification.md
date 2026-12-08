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

## Enhancement pass

Re-verified against current source under the same fixed setup (seed 42,
`realism_v1`, "standard diversified farm", 365 days). No runtime was run.

- `vaccineEfficacy` unchanged (`vaccine-efficacy.ts:6-9`); `checkVaccineFridge`
  is `herd-work.ts:560-581` with the increment at `:577` and the `>= 9 °C`
  threshold at `:571`/`VACCINE_FRIDGE_EXCURSION_C` `:49`.
- `powerAvailable` is `power-system.ts:215-224`; `advanceHerdWorkNight`
  (`herd-work.ts:583-597`) still reads it.
- The cold-chain roll is `herd-health-programme.ts:333-355`; the task record's
  independent result draw is `:269-281`; `healthProgrammeCoverage` is
  `:488-499`; `get_herd_health_status` is `herd-health.ts:146-163`.
- `vaccinationCoverageFor` is `livestock-disease.ts:97-123`; the annual-risk
  formula is `:288-294`; `vaccinateHerd` is `:361-389` and no-ops within 30
  days (`:369-376`).
- `HerdState.vaccinations` is declared at `herd-state.ts:280-281` with no
  invariant validator; `assertHerdWorkState` fridge bounds are
  `invariants-extra.ts:949-955`.
- New: `get_herd_health_status` mixes a per-herd scope with farm-wide
  `coveragePct` (`herd-health.ts:160` vs `herd-health-programme.ts:488-499`).

What could not be verified: exact excursion counts or cold-chain roll values
for a specific seed/outage; no live run, bun test, dispatcher probe or lat CLI
was used. Queries used: `fridgeExcursions`, `fridgeTempC`, `vaccinations`,
`annualRisk|vaccinationCoverage`, `powerAvailable`, `vaccine`. Evidence
classes: source-verified only; runtime not re-probed.
