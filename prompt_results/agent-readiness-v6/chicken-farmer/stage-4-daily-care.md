# Stage 4 — Daily care — chicken farmer

**Verdict: Partially functional. Evidence: source-verified.**

The agent feeds/waters/collects, runs species chores and predation control, and must find every action through discovery.

## Evidence matrix

| Gate | Tool / action | Registration & availability | Handler → state | Evidence |
|---|---|---|---|---|
| Exposed | `manage_livestock feed/water/collect`, `manage_water`, `perform_species_chore check_brooder/manage_litter/collect_eggs`, `husbandry_task`, `manage_predication` | `tools/livestock/registry-livestock.ts`, `tools/registry/animal-care.ts`, `tools/registry/species-husbandry.ts`, `tools/registry/predation.ts` | one entry per group; no duplicate found | source-verified |
| Executed | `engine/species-husbandry.ts#advanceSpeciesChoresNight` | live Night caller in `engine/labor-system.ts#runNightDomainPasses` (v6 remediation) | decays litter, expires brooder readings, emits bounded missed-chore notices with health penalties | source-verified |
| Effective | care ledger | charge once per action; reserves and litter units persist | caller-supplied `skill` ignored (`routine-husbandry.ts#routineOperatorSkill`) | source-verified |
| Predation | `engine/predation.ts` | register/install/hygiene/status/dispose wired | proofing materially changes raid outcome | source-verified |
| Capacity | scheduler | direct chores can bypass scheduler capacity | documented caveat; no phantom completion | source-verified |

## Trace

- **Exposed:** all care actions are provider-visible, but split across four tool names (CHK-03).
- **Reachable:** chores require owned herd, cash and owner/worker hours; rejection codes name enabling tools.
- **Executed / effective:** synchronous care mutations plus a canonical Night species pass; direct chores do not mint credits.
- **Observable / recoverable:** missed-chore notices are actionable and bounded; recovery actions are registered.
- **Settled / durable:** care costs post to ledger; litter/health state survives ticks.
- **Repeatable:** safe guard paths; economics unproven (CHK-01).

## What works
The v6 remediation consolidated `advanceSpeciesChoresNight` into `runNightDomainPasses`; routine-procedure skill is now state-derived rather than caller-forged.

## What is broken or missing
CHK-03 (Medium) — the advertised `manage_poultry`/`manage_livestock` split hides daily-care ownership from an agent searching one tool.

## How to fix
Publish `poultryNextActions[]` in `buildObservation` with each due action's owning tool name and action; include the owner tool in generic `VALIDATION_ERROR` data.
