# Stage 5 - Dystocia

Trace `manage_livestock action=assist_birth`, calving/parturition aliases, method costs, operator skill, seeded losses, and dam/calf outcomes.

Verdict: **Functional** (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `manage_livestock` action `assist_birth` handled by `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#assistBirthLivestock` (`registry-livestock-husbandry.ts:762-905`). |
| Aliases | Method via `stringArg(input,'method')` (`jack|vet|section`); operator via `operatorId|operator_id`. |
| Reachable | Only within the last 7 days of gestation: `breeding.status === 'bred'` and `daysBred >= gestationDays - 7`, otherwise `VALIDATION_ERROR` with `daysBred` (`:768-785`). |
| Costs | `ASSIST_FEES_CENTS` per method (jack/vet/section), checked against cash and posted to `veterinary`/`cash` (`:816-870`). |
| Operator skill | `routineOperatorSkill(state, operatorId)` clamped 0-1; the caller cannot set it (`:807-812`). |
| Seeded losses | Jack on a non-routine case draws on the `livestock` stream keyed by year/phase/herd; loss probability scales with `2 - operatorSkill`; section always saves the calf at a dam health penalty (`:838-858`). |
| Dam/calf outcomes | Head gain, `newbornHead`, dam health penalty, breeding reset to open, and birth/death movements are written once (`:858-905`). |
| Automatic parity | The Night calving path uses the same `dystociaRisk` via `src/farmbench/engine/livestock-husbandry.ts#dystociaAtCalving` (`:634-677`) with a different RNG coordinate, and records birth/death in `src/farmbench/engine/livestock-tick.ts:1810-1850`. |

## Trace

- `assist_birth { herdId, method, operatorId }` -> due check -> risk -> fee -> seeded outcome -> `recordHerdBirth` -> movement -> withdrawal/sale state unchanged.
- A repeat call is refused because breeding resets to `open` after a successful birth.
