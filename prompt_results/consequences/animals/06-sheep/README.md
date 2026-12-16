# Consequence audit - sheep (`sheep`)

Source-first refresh of the sheep consequence chain: grazing/mineral neglect -> parasites, foot
lameness and copper toxicity -> flock-wide disease and mortality debt -> wool and lamb/cull grade
loss -> buyer refusal and multi-year flock memory.

## Scope

- Enterprise: catalog species `sheep` (8-80 head, `pasture`, feed `sheep-mineral`, products
  `lamb`, `wool`, `manure`).
- Coupled systems: paddocks/grazing, minerals (sheep-mineral vs cattle mineral-mix), guardian
  dogs/predation, wool clip, carcass processing, sale gate.
- Wool lot ids are `WOOL-<yearIndex>-<herdId>`; herd ids are persisted `HerdState.id` values.

## Run identity

| Field | Value |
|---|---|
| Seed | `1`; repeats `2`/`3` specified, not executed |
| Ruleset | `standard` (prompt default). Source note: `resolveRunConfig` resolves `realism_v1` |
| Opening scenario | canonical; only `H-001` layer seeded, so a sheep flock is bought |
| Observability / detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365; 730 for multi-year flock memory |

No runtime probe was authorized.

## Evidence classes

**source-verified**, **committed-artifact**, **runtime-probed: none**, **historical**.
A helper without a caller is not credited as a consequence.

## Overall verdict

**Partially functional.** Technical support: **partial**. Economic support: **partial**.

Strengths (source-verified): grazing rest and parasite decay are clock-based
(`src/farmbench/engine/grazing.ts#PADDOCK_REST_DAYS_REQUIRED` 21, `#RESIDUAL_MIN_CM` 8,
`#PARASITE_DECAY_PER_REST_DAY` 0.95); copper toxicity from cattle mineral is a real disease with
dose stamps, bounded per-head attribution and a withdrawal treatment that blocks sale
(`src/farmbench/engine/livestock-nutrition.ts#applyMineralTick`, `#applyCopperPoisoning`,
`#COPPER_TOXICITY_WITHDRAWAL_DAYS` 28, `#COPPER_DOSING_PER_HEAD_CAP` 100); the annual wool clip is
single-authority and graded (`src/farmbench/engine/livestock-husbandry.ts#applyWoolClip`,
`src/farmbench/engine/animal-enterprises.ts#woolGradeForHerd`,
`#fleeceConditionGrade`); sheep carcass grade consumes condition/health/quarantine/cull class
(`src/farmbench/engine/livestock-processing.ts#sheepCarcassGradeForHerd`).

Gaps: the sheep cull class exposes a lameness input that no caller supplies (SH-01); manure
handling wage is posted only for swine; disposal compounding is one-shot; pen cleaning is
feedlot-only. No runtime season was executed, so gate 10 is not verified.

## Coverage caveats

- No runtime evidence; seeded parasite, copper and predation outcomes are not claimed.
- Prior sheep audit findings are historical leads only.
