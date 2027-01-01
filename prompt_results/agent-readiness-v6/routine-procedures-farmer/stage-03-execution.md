# Stage 3 — Execution

> **Pre-remediation audit snapshot (2026-12-29).** Current status: all open findings are implemented and verified — see [findings-and-fixes.md](findings-and-fixes.md#implementation-status). The evidence below is preserved as the original audit.

Question: do `manage_livestock` actions `dehorn`, `castrate`, `tag_id`,
`hoof_trim` and `dental` exist with the right schema, species gates, per-head
cost, seeded complication and bounded records, and reach the real handler?

## Evidence matrix

| Gate | Result | Evidence class | Where |
|---|---|---|---|
| Exposed | partial | `source-verified` | One registry entry, action reachable as string, but names omitted from description/enum (RP-04) |
| Reachable | yes | `source-verified` | herd gate, phase `M/A/E`, `available: state.livestock.length > 0`, opening `H-001` |
| Executed | yes (source) | `source-verified` | `manageLivestock` → `manageLivestockHusbandry` → `HUSBANDRY_ACTION_HANDLERS` → `routineProcedureHusbandry` → `applyRoutineProcedure` |
| Effective | yes | `source-verified` | cash posted, records appended, health changed, RNG drawn on `husbandry.routine` |
| Observable | partial | `source-verified` | `inspect` returns records; duplicate refusal is specific; no follow-up (RP-02) |
| Durable | yes | `source-verified` | persisted on herd; cap 20 + high-water sequence; invariant checked |

## Registry / schema trace

- Registration: `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`,
  order 81, tool `manage_livestock`, domain `livestock`, phase `M/A/E`,
  `prerequisite: 'livestock'`, `available: (state) => state.livestock.length > 0`.
  `TOOL_REGISTRY` sorts by order and throws on duplicate names
  (`src/farmbench/tools/registry.ts`), so the entry is unique.
- Provider-visible description names `inspect, feed, water, collect, treat,
  sell, movement, report_disease, standstill_status, depopulate, minerals,
  colostrum, breed, reserves, growth_curve, shelter, microclimate,
  manage_feed_safety, parturition` and the two sheep aliases. It does **not**
  name `dehorn`, `castrate`, `tag_id`, `hoof_trim`, `dental` or `pen_cleaning`.
  `MANAGE_LIVESTOCK_ACTIONS` (`src/farmbench/tools/livestock/registry-livestock.ts`,
  line 3660) likewise omits all five but includes `pen_cleaning` (RP-04).
- Exported schema: `exportToolSchemas` (`registry.ts`) publishes
  `fallbackInputSchema` from `toolArgSchema`; `action` is `{ type: 'string' }`
  (no enum), and `fallbackArgKeysFor('manage_livestock')` merges the per-tool
  keys with `COMMON_TOOL_ARG_KEYS` (which includes `operatorId`/`operator_id`)
  and filters out `skill`. `normalizeToolArgKeys` maps snake_case to camelCase;
  `validateToolArgs` validates with the shared Ajv instance before dispatch.
  Therefore all six action strings are **reachable** by an agent that knows
  them, despite not being advertised.
- Dispatch: `manageLivestock` (`src/farmbench/tools/livestock/registry-livestock.ts`,
  line 257) → `manageLivestockHusbandry`
  (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry`,
  line 80; current owner, not `registry-livestock.ts`) → `HUSBANDRY_ACTION_HANDLERS`
  maps `dehorn`, `castrate`, `tag_id`, `hoof_trim`, `dental`, `pen_cleaning` to
  `routineProcedureHusbandry` (lines 1617-1639). `invokeTool` is in
  `src/farmbench/runner/dispatcher.ts#invokeTool` (line 961).
- Phase lock: `isToolAvailableInPhase` refuses at night with `PHASE_NOT_ALLOWED`
  and `enablingTool: 'advance_one_day'`.
- Evidence: `source-verified`.

## Handler → engine mutation trace

- `routineProcedureHusbandry` (line 1410):
  - rejects unknown string with `UNKNOWN_PROCEDURE`;
  - rejects swine for `dehorn`/`hoof_trim`/`dental` with `WRONG_SPECIES` (the
    engine would return `SPECIES_NOT_ALLOWED`, RP-03);
  - refuses a second same-day record of the same procedure with
    `PRECONDITION_FAILED` (`alreadyRecorded`, same `yearIndex` and `day`);
  - calls `routineOperatorSkill(state, operatorId)` (stage 2);
  - calls `applyRoutineProcedure(state, herd.id, action, skill, state.clock,
    context?.seed ?? 'farmbench', operatorId)`.
- `applyRoutineProcedure` (`src/farmbench/engine/routine-husbandry.ts`):
  - unknown herd → `UNKNOWN_HERD`; species gate →
    `procedureAllowsSpecies` → `SPECIES_NOT_ALLOWED`; skill gate →
    `SKILL_TOO_LOW`; qualification gate for dehorn/castrate →
    `OPERATOR_NOT_QUALIFIED`; cash gate → `INSUFFICIENT_FUNDS`;
  - cost is `Math.max(1, Math.round(procedure.costCents * Math.max(1, herd.head)))`
    — per head, integer, no caller economics;
  - RNG: `uniform(seed, 'husbandry.routine', clock.day,
    rngPhaseCoordinate(clock.yearIndex, 'night', 'routine', herdId), sequence)`
    compared with `procedure.complicationRate`; `'husbandry.routine'` is in
    `RNG_STREAMS` (`src/farmbench/core/rng.ts`);
  - posts `veterinary` debit / `cash` credit via `postLedgerEntry` and sets
    `finance.cashCents` from `accountBalanceCents(ledger, 'cash')`;
  - appends the record to `herd.procedures`, keeping at most
    `MAX_PROCEDURES_PER_HERD` (`20`) via oldest-drop, and persists
    `procedureSequence` as a high-water mark;
  - record id is `PROC-${yearIndex}-${herdId}-${procedureId}-${sequence}`;
  - health changes by `+welfareDelta` (or `+welfareDelta - 5` on complication),
    clamped 0..100;
  - on complication also calls `recordTreatment` and appends to
    `herd.treatments` (stage 6).
- Invariants: `assertExpansionState`
  (`src/farmbench/engine/state/invariants-extra.ts`, line 650) rejects more than
  20 procedures, unknown procedure ids, and out-of-range days.
- Committed coverage: `tests/unit/engine/animal-care-expansion.test.ts` (cost,
  record, skill, determinism, `MAX_PROCEDURES_PER_HERD`) and
  `tests/entity-ids.test.ts` (ids never repeat in the ring) —
  `committed-artifact`.

## Outcome

**Executed — yes.** The action path is real, priced, seeded and bounded. The
two execution-level defects are discoverability (RP-04), the swine code drift /
id parsing (RP-03) and the chore-allowance bypass (RP-07).

