# Stage 7 - Daily management chores: best and worst

**Entity:** `broiler`. **Scenario:** seed `farmer-seed-12`, `realism_v1`, 300 chicks, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Fully functional.** Broiler-relevant chores exist (brooder check, litter, mortality pickup), are paid and once per phase, run through persisted state, and skipped chores have real consequences.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `perform_species_chore`, `register_species_detail`, `get_species_status`, `manage_livestock` feed/water, `tag_id`. |
| Reachable | PASS | Species detail registration once; chores then available for poultry. |
| Executed | PASS | `performSpeciesChore` charges labour/cash and records the chore; `advanceSpeciesChoresNight` applies decay/deviation.
| Effective | PASS | Brooder health delta, litter health delta, mortality pickup; `tag_id` allowed for broilers.
| Observable | PASS | `speciesChoreAlerts`, status tools, care ledger.
| Settled / durable | PASS | Chore records and litter persist.
| Repeatable | PASS | Once per phase, repeats next phase.

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Register | `register_species_detail` | broiler species | `registerSpeciesDetail` | creates seam | n/a | `speciesDetail` | status | none | `species-husbandry.ts#registerSpeciesDetail` | source-verified |
| Brooder | `perform_species_chore check_brooder` | registered | `performSpeciesChore` | check stamp, cost | brooder assessment | species detail | alert | 900c | `species-husbandry.ts#SPECIES_CHORES` | source-verified |
| Litter | `manage_litter` | registered | `performSpeciesChore` | litter up, bedding stamp | -2/night | litter, care | alert | 1,400c | same | source-verified |
| Mortality pickup | `mortality_pickup` | any species | `performSpeciesChore` | cost, care stamp | disposal clock | care ledger | alert | 1,200c | same | source-verified |
| Tag | `manage_livestock action=tag_id` | broiler allowed | `applyRoutineProcedure` | skill/cash gate, seeded complication | n/a | procedures | result | 600c | `routine-husbandry.ts#ROUTINE_PROCEDURES` | source-verified |

## Findings in this stage

None.

## Positive evidence

- `tag_id` admits broilers (the prompt's "partially resolved" claim is confirmed): `ROUTINE_PROCEDURES.tag_id.allowedSpecies` includes `broiler`.
- Chores are claimable only once per phase, and blocked chores return specific codes rather than applying a silent benefit.
- Skipped chores have consequences at Night (litter decay, brooder deviation), and the care ledger exposes neglect.

## Negative evidence / gaps

- No broiler-specific "weigh pen" chore in `SPECIES_CHORES`; weighing is a separate herd-work session, so an agent must discover it to keep `avgWeightKg` accurate.
