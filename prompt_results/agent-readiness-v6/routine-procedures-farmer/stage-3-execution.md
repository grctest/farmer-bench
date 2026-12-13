# Stage 3 - Execution

Trace `manage_livestock` actions `dehorn`, `castrate`, `tag_id`, `hoof_trim`, and `dental`: exact action names, species gates, per-head cost, seeded complication, and bounded records.

Verdict: **Functional** for the five headline procedures; `pen_cleaning` is not dispatched (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | One `manage_livestock` entry (`src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`); the five actions map to `routineProcedureHusbandry` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1593-1597`). `tag_id` is the real name (no invented `tag`); `scrapie_tag` delegates to it for sheep (`src/farmbench/tools/livestock/registry-livestock.ts:326-345`). |
| Species gates | Engine `procedureAllowsSpecies` against `ROUTINE_PROCEDURES[*].allowedSpecies` (`routine-husbandry.ts:39-118`); the handler also pre-rejects swine for dehorn/hoof_trim/dental with `WRONG_SPECIES` (`registry-livestock-husbandry.ts:1384-1396`). The two refusals use different codes for the same case (RP-03). |
| Per-head cost | `max(1, round(costCents * max(1, head)))` (`routine-husbandry.ts:262-265`), posted `veterinary`/`cash` with ledger-derived cash (`:310-330`). |
| Seeded complication | Draw on the dedicated `husbandry.routine` stream (`routine-husbandry.ts:267-275`; stream listed in `src/farmbench/core/rng.ts#RNG_STREAMS`), keyed by year/night/herd/sequence; `complication = draw < complicationRate`.
| Bounded records | Cap 20 per herd with a sliding keep (`MAX_PROCEDURES_PER_HERD`, `:183`, `:252-260`); unique id `PROC-<year>-<herd>-<procedure>-<sequence>` with a persisted `procedureSequence` (`:246-258`, `:300-306`). |
| Idempotency | The handler refuses a same-day repeat of the same procedure (`PRECONDITION_FAILED`, `registry-livestock-husbandry.ts:1388-1410`). |
| Welfare/health | Health moves by `welfareDelta - 5` on a complication (`routine-husbandry.ts:335-350`). |
| **Dead action** | `ROUTINE_PROCEDURES.pen_cleaning` and the `applyRoutineProcedure` pen-cleaning branch (`routine-husbandry.ts:93-101`, `:226-231`, `:355-360`) have **no public caller**: `HUSBANDRY_ACTION_HANDLERS` omits `pen_cleaning`, and `src/farmbench/engine/species-husbandry.ts:680-686` advertises `enablingTool: 'manage_livestock action=pen_cleaning'` which returns `VALIDATION_ERROR {action}`. The working equivalent is `remediate_pen` (`src/farmbench/tools/livestock/registry-livestock.ts:3356-3420`). (RP-04) |

## Trace

- `manage_livestock { action: 'castrate', herdId, operatorId }` -> species gate -> skill -> qualification -> cash -> seeded draw -> record + optional treatment -> health change -> ledger.
- `pen_cleaning` via `manage_livestock` -> unknown action; `remediate_pen` -> paid pen remediation.
