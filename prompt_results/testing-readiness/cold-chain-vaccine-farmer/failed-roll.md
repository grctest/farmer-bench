# Path 2 — failed vaccination roll leaves no record

## Claim under test

Prompt §3.2: a failed vaccination roll must leave no vaccination record and no coverage flag.

## What the code does [SV]

`src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic` (`:200-381`):

- Skill, certification, due-date and cash checks run first (`:220-251`).
- For `kind === 'vaccinate'` with a pathogen, `efficacy = vaccineEfficacy(state)` (`:312`), a seeded roll on `health.treatment` is drawn (`:313-324`), and `effective = coldChainRoll < efficacy` (`:325`).
- `vaccinateHerd(updatedHerd, profile.pathogen, clock, efficacy)` is called **only inside `if (effective)`** (`:327-334`). On failure, no `herd.vaccinations` entry is added.
- `data` always reports `{vaccineEfficacy, vaccineEffective}` (`:326`, `:376-379`), so the agent sees the failure.

`src/farmbench/engine/livestock-disease.ts#vaccinationCoverageFor` (`:60-...`) counts only live, unexpired, matching vaccination records scaled by stored efficacy, so a failed dose contributes zero coverage.

## Observed state changes / rejection codes / score effect

- Failed roll: task status `complete` and veterinary/cash posting still occur (the dose was paid for), but `herd.vaccinations` is unchanged and `vaccinationCoverageFor` sees no dose.
- No "coverage flag" is written by the roll itself. See `downstream-cost.md` for the separate programme-coverage effect.

## Bottom line

**Guarded** (source-verified; no session probe).
