# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree, with a fixed-seed runtime probe (`seed = "1"`, no live model provider).

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Primary call sites |
|---|---|---|---|---|
| `src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy` | yes | yes | yes | `herd-work.ts` re-export; `herd-health-programme.ts:350`; `herd-work.ts:891` |
| `src/farmbench/engine/herd-work.ts#advanceHerdWorkNight` | yes | yes | yes | `labor-system.ts:579` (Night) |
| `src/farmbench/engine/herd-work.ts#VACCINE_FRIDGE_EXCURSION_C` | yes | yes | yes | `herd-work.ts:827`, `herd-work.ts:892` |
| `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic` | yes | yes | yes | `herd-health.ts` `run_herd_diagnostic` tool |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | phase commit and tests |

## Supporting source files (all present)

- `src/farmbench/engine/vaccine-efficacy.ts`
- `src/farmbench/engine/herd-work.ts`
- `src/farmbench/engine/herd-health-programme.ts`
- `src/farmbench/engine/livestock-disease.ts`
- `src/farmbench/engine/livestock-tick.ts`
- `src/farmbench/engine/livestock-health.ts`
- `src/farmbench/engine/power-system.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/state/invariants-livestock.ts`
- `src/farmbench/engine/state/invariants-extra.ts`
- `src/farmbench/tools/registry/herd-health.ts`
- `src/farmbench/tools/registry/herd-work.ts`
- `src/farmbench/tools/registry/animal-care.ts`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/livestock-systems.md#Preventive herd health` | yes |
| `lat.md/livestock-systems.md#Herd-work days` | yes |
| `lat.md/livestock-systems.md#Vaccine efficacy after fridge excursions` | yes |
| `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` | yes |
| `lat.md/environmental-systems.md#Worker safety` | yes |
| `lat.md/compliance-trade.md#Food safety` | yes |
| `lat.md/tool-catalog.md#Field and animals` | yes |

## Runtime probe

Method: `bun` script executed directly against the engine using
`buildStartingState(loadCatalogBundle())` with `seed = "1"`. Starting herd:
`H-001` (layer, 60 head, day 1, morning). No model provider was invoked.

Observed (condensed):

| Probe | Observation |
|---|---|
| `vaccineEfficacy` at 0/1/5/9/10/11/20 excursions | 1, 0.9, 0.5, 0.1, 0, 0, 0 |
| `advanceHerdWorkNight`, outage, no generator | temps 8→12→16→20…; excursions start at 1 on night 2; efficacy 0 at night 11 |
| `advanceHerdWorkNight`, outage, 100 kW generator with fuel | `powerAvailable` true; temps 4–6 every night; 0 excursions; efficacy 1 |
| `runHealthDiagnostic` with 10 excursions | `vaccineEfficacy: 0`, `vaccineEffective: false`, `enablingTool: manage_herd_work`, **0 vaccination records** |
| Post-failure programme state | `vaccinate` task `status: complete`, `programmeCoveragePct: 100`, `vaccinationCoverageFor(...): 0` |
| `assertStateInvariants` after failure | no throw; `stateInvariantVerdicts` all `ok: true` |
| `runHealthDiagnostic` repeat, next day, no `allowEarly` | `TASK_NOT_DUE` (nextDueYearIndex 1, nextDueDay 1) |
| `runHealthDiagnostic` repeat with `allowEarly: true` | OK, still `vaccineEffective: false`, charged again |
| Cash delta per diagnostic | −2,500 cents |
| `advanceHerdDisease` infection scan (seed 1, 25 years) | real hit on year 4 day 39 for both control and failed-vaccination herd; severity 0.3, 14 days, quarantined |

## Summary

- Prompt source anchors checked: 5; missing: 0; zero-caller: 0.
- Prompt checks verified: 5; implemented-as-documented: 4; finding: 1 (free programme coverage flag after failed roll).
- Additional code-level gap: `advanceHerdDisease` accepts `vaccineEfficacy`/`coveragePct` but the live Night tick never passes them; `husbandry_task` vaccination stores full 1.0 efficacy instead of the rolled efficacy.