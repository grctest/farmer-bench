# Stage 3 - Execution

Do `manage_livestock` actions `dehorn`, `castrate`, `tag_id`, `hoof_trim` and `dental` dispatch with exact action names, species gates, per-head cost, seeded complication and bounded records?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | Five actions are in `HUSBANDRY_ACTION_HANDLERS` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1578-1582`); `tag_id` is the real action (no invented `tag`). |
| Reachable | Pass | Requires an existing herd; owner/empty operator passes; cash and skill checked before mutation. |
| Executed | Pass | Handler calls `applyRoutineProcedure` (`registry-livestock-husbandry.ts:1401`). |
| Effective | Pass | Cash is posted, health moves by `welfareDelta`, complication deducts 5 health, record appended (`src/farmbench/engine/routine-husbandry.ts:302-347`). |
| Observable/recoverable | Partial | Rejections are specific (`SKILL_TOO_LOW`, `SPECIES_NOT_ALLOWED`, `INSUFFICIENT_FUNDS`, `OPERATOR_NOT_QUALIFIED`); duplicate same-day procedure returns `PRECONDITION_FAILED` (`registry-livestock-husbandry.ts:1381-1397`). |
| Settled/durable | Pass | `finance.cashCents` is derived from the posted ledger (`routine-husbandry.ts:348-355`). |
| Repeatable | Pass | Records are capped at `MAX_PROCEDURES_PER_HERD` (20) with the oldest pruned (`routine-husbandry.ts:255-258`). |

## Trace

- Public tool/action: `manage_livestock` `action=dehorn|castrate|tag_id|hoof_trim|dental`.
- Exact schema: `action`, `herdId`, optional `operatorId`/`operator_id`; caller `skill` is filtered from the `manage_livestock` fallback surface (`src/farmbench/tools/input-schema-fallbacks.ts:989`).
- Registration/availability: `HUSBANDRY_ACTION_HANDLERS`; `pen_cleaning` is **not** registered (see RP-04).
- Handler: `routineProcedureHusbandry` -> `applyRoutineProcedure`.
- Engine mutation: ledger post(s), `procedures`, `procedureSequence`, optional `treatments`, `healthPct`.
- Scheduler/Night caller: none for the procedure itself; complications enter the treatment/withdrawal seam read on Night.
- Persisted state/invariants: bounded `procedures` (20), monotonic sequence from max retained record, unique per herd/procedure/sequence.
- Observation/alert: same-day duplicate guard; records surface through the sale multiplier.
- Ledger/NAV: `veterinary` debit / `cash` credit, plus a 50% complication charge.
- Source symbols: `src/farmbench/engine/routine-husbandry.ts#ROUTINE_PROCEDURES`, `#procedureAllowsSpecies`, `#applyRoutineProcedure`, `#MAX_PROCEDURES_PER_HERD`.
- Evidence class: source-verified.

## Notes

Per-head cost is `max(1, round(costCents * max(1, head)))` (`routine-husbandry.ts:259-262`), an integer. Seeded complication uses the `husbandry.routine` stream with a phase coordinate keyed by herd, procedure and sequence (`routine-husbandry.ts:266-273`). `pen_cleaning` exists in the engine table but has no `manage_livestock` handler, so it cannot be executed through that action (RP-04); it is still reachable as a care task through `husbandry_task task=pen_cleaning` (`animal-care.ts:344`).
