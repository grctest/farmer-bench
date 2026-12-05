# Stage 3 — Execution

Verdict: **Partially functional**. The five actions execute end-to-end with
per-head integer fees, species gates, seeded complications on the
`husbandry.routine` stream, bounded sequenced records, and balanced ledger
postings; species rejection codes split between handler and engine (RP-03),
and engine-only `pen_cleaning` has no tool door.

## Evidence matrix

| Tool / schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger | File:symbol | Verdict / class |
|---|---|---|---|---|---|---|---|---|---|
| `manage_livestock` actions `dehorn`/`castrate`/`tag_id`/`hoof_trim`/`dental` (herdId, operatorId?, skill ignored) | order 81 `M/A/E`; husbandry table keys | `routineProcedureHusbandry` → `applyRoutineProcedure` | record appended (cap 20), health ±, treatment on complication | none needed (sync paid action); draw uses night-phase coordinate | `herd.procedures[]`, `procedureSequence`, treatments | result complication + base costCents | base fee + complication fee (see stage 6 pre-check gap) | `registry-livestock-husbandry.ts:1353-1437,1571-1575`; `engine/routine-husbandry.ts:213-361` | Partial — RP-03 |
| `manage_livestock action=pen_cleaning` | **none** (no table key, not in advertised enum) | falls through → `VALIDATION_ERROR` | none | — | — | species alert names it (stage 1) | none | `registry-livestock-husbandry.ts:1555-1576`; `registry-livestock.ts:401` | Not functional (this sub-action) |
| `husbandry_task task=pen_cleaning` | animal-care order 90 `M/A/E` | care-task handler | care record + reserves/health per spec | Night care decay via tick | `herd.care.recentTasks` | result cost/health | spec cost + wage if bound | `tools/registry/animal-care.ts:295-528`; `engine/care.ts:81,182` | Pass (separate door) |

## Trace

- Dispatch: `manageLivestock` → followups (null) → `manageLivestockHusbandry`
  table (husbandry:1571-1575) → `routineProcedureHusbandry` (1353-1437):
  `isRoutineProcedure(action)` gate, swine pre-check (1364-1375), same-day
  duplicate check (1376-1392, `PRECONDITION_FAILED` — day granularity despite
  “this tick” wording), engine call with state-derived skill.
- Engine (`applyRoutineProcedure:222-361`): unknown procedure/herd codes;
  species via `procedureAllowsSpecies` (233-235 → `SPECIES_NOT_ALLOWED`);
  skill floor (236-238); qualification for dehorn/castrate (239-244);
  sequence = max(persisted `procedureSequence`, suffix scan of retained
  records)+1 (245-254) — PROC ids survive the 20-cap rollover (256-258 slice
  keeps newest 19 + new); cost `round(costCents × max(1,head))` integer
  (259-262); cash pre-check on **base cost only** (263-265, stage 6);
  complication draw `uniform(seed,'husbandry.routine',day,phaseCoord,sequence)`
  (266-273) vs published rates (dehorn .06, castrate .08, tag .01, hoof .04,
  dental .03); record with `PROC-<year>-<herd>-<proc>-<seq>` id; health
  `+welfareDelta −5 if complication` clamped (338-346); ledger veterinary/
  cash, cash synced from ledger balance (302-356).
- **RP-03 species codes (Low, confirmed):** handler returns `WRONG_SPECIES`
  only for swine×{dehorn,hoof_trim,dental} (1364-1375); every other mismatch
  (e.g. layer dehorn, broiler dental) reaches engine `SPECIES_NOT_ALLOWED`.
  Same semantic refusal, two codes depending on species — agents retrying on
  code string see inconsistent taxonomy.
- `pen_cleaning` engine path (228-232 tick claim, 357-359 care record) is
  unreachable via `manage_livestock`; only the care-task door works, with
  different cost/effect semantics. Engine table ≠ tool surface.
- Phase: manage_livestock `M/A/E` registry phase enforced by dispatcher
  (`isToolAvailableInPhase`), Night/reflection blocked — correct for paid sync work.

## Gates

Exposed: Partial (RP-03 codes; pen_cleaning; stage-1 discoverability).
Executed ✓. Effective ✓ (health/record/treatment). Settled ✓ base+complication
postings (pre-check gap stage 6). Repeatable ✓ (next day; sequence monotonic).
