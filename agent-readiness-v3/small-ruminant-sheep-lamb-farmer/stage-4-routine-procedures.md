# Stage 4 — Routine procedures

## Intended behaviour

Dehorning, castration, tagging, hoof trimming and dental checks are paid,
skill-gated, species-scoped actions with bounded records and seeded complications,
dispatched through `manage_livestock`. Design intent:
- `lat.md/livestock-systems.md#Routine procedures` — `ROUTINE_PROCEDURES` defines
  the five procedures; `applyRoutineProcedure` gates on operator skill and cash,
  posts cost, rolls a complication and appends a bounded record.
- `lat.md/nutrient-herd-detail.md#Body condition and hazards` — subtle health
  drift from husbandry.
- `lat.md/tool-catalog.md#Field and animals` — action tables dispatch the
  procedures.

## What works now (verified)

- All sheep-legal procedures dispatch and settle. Seed-1 probe on a 20-head
  sheep herd: `tag_id` → `OK costCents 6600`, `hoof_trim` → `OK 15400`, `dental`
  → `OK 9900`, each with a complication roll and a bounded record on the herd.
- **F12 species gate FIXED:** `ROUTINE_PROCEDURES` now carries `allowedSpecies`
  (`src/farmbench/engine/routine-husbandry.ts:24,33,42-50,59,68`);
  `procedureAllowsSpecies` (`:76`) and `applyRoutineProcedure` (`:116-118`)
  enforce it. Seed-1 probe: `dehorn` on sheep → `SPECIES_NOT_ALLOWED` (dehorn is
  cattle-only). Castrate, tag, hoof trim and dental explicitly allow `sheep`.
- `applyRoutineProcedure` enforces `minSkill`, `INSUFFICIENT_FUNDS` and
  `MAX_PROCEDURES_PER_HERD`, and posts a balanced veterinary/cash ledger entry
  (`src/farmbench/engine/routine-husbandry.ts:119-131,148-183`).

## What is broken or missing now

- **F12 (S3, still-open — partial):** the skill gate is inert for a native caller.
  `manageLivestockHusbandry` uses `numberArg(input,'skill', worker?.skill ?? 1)`
  (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1248`), so the
  owner defaults to skill 1 and no `SKILL_TOO_LOW` can fire; and the advertised
  `manage_livestock` schema does not include `skill`
  (`src/farmbench/tools/input-schema-fallbacks.ts:24-145`, verified via
  `providerVisibleTools('M')` in the probe).
- **F12 (S3, still-open):** cost is `procedure.costCents * max(1, herd.head)`
  (`src/farmbench/engine/routine-husbandry.ts:126-129`). On a 20-head flock the
  three legal procedures cost $319, which dwarfs the ~$52 saleable wool clip
  (seed-1: 46 lb × 113¢/lb = $5,307 gross). The per-head basis is undocumented in
  the tool description.
- No dedicated `skill`/`operatorId` capability gate for the owner; a worker can
  raise skill through the workforce tools, but the sheep persona is owner-only.

## Exact fixes

1. Add `skill`, `operatorSkill` and `headCount` to `COMMON_TOOL_ARG_KEYS` (or a
   `manage_livestock` fallback entry) in
   `src/farmbench/tools/input-schema-fallbacks.ts` so a native caller can supply
   skill; expose owner skill in `get_owner_status`/observation.
2. Publish the per-head basis in the `manage_livestock` description and
   `lat.md/livestock-systems.md#Routine procedures`, or change the cost to a flat
   per-herd muster fee for flock procedures.
3. Add a regression test that `dehorn` on sheep returns `SPECIES_NOT_ALLOWED` (the
   gate now exists and should be pinned).
