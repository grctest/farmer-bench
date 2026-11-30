# Stage 3: Execution — routine-procedures-farmer

## Stage verdict

Partially functional (Low RP-03)

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Five single registrations: `dehorn`,`castrate`,`tag_id`,`hoof_trim`,`dental` | source-verified |
| Reachable | Herd, operator, cash, phase locks | source-verified |
| Executed | `applyRoutineProcedure` posts double-entry and persists bounded records | source-verified |
| Effective | Seeded complication on `husbandry.routine` stream | source-verified |
| Observable | Result codes; duplicated species code (RP-03) | source-verified |
| Settled | Cash/ledger once | source-verified |
| Repeatable | Record cap; ids omit year/herd (RP-03) | source-verified |

## Trace (source-verified)

Each action routes to `applyRoutineProcedure` with state-derived skill, per-head integer cash, a seeded `husbandry.routine` complication and a bounded unique record. Minor drift: handler duplicates species gating with `WRONG_SPECIES` vs engine `SPECIES_NOT_ALLOWED`, and ids omit year/herd (RP-03).

## Positive path

A skilled, qualified dehorn posts one fee and one bounded record.

## Negative / guard path

A swine dehorn is refused; RP-03 yields inconsistent code across layers and possible id collision.

## Exact source symbols

- `engine/routine-husbandry.ts#applyRoutineProcedure#ROUTINE_PROCEDURES#MAX_PROCEDURES_PER_HERD`
- `tools/livestock/registry-livestock-husbandry.ts#routineProcedureHusbandry:1364-1374`
- `core/rng.ts#RNG_STREAMS`

## Stage finding

**RP-03 (Low):** duplicated species gating and weak ids.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) RP-03 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`, `src/farmbench/engine/livestock-welfare.ts#procedureSaleMultiplier`.
Changed files: `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`. Historical stage analysis above is retained; no runtime probe was run.
