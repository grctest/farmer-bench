# Consequence audit - guardian dogs (`guardian_dog`)

Source-first refresh of the guardian-dog consequence chain: neglect/injury/stale walk/bad yard ->
decayed deterrence -> predation spread to protected livestock -> disposition/replacement,
liability and multi-year herd memory.

## Scope

- Enterprise: catalog species `guardian_dog` - housing `yard`, 0-4 working animals, **no saleable
  products**. Working dogs are obtained only through `buy_livestock`.
- Coupled systems: species chores (`walk_guardian_dogs`, `repair_yard`, `water_yard`), welfare,
  predation/guardian assignment, owner wellbeing and bite liability, disposal/replacement.
- Herd ids are persisted `HerdState.id` values.

## Run identity

| Field | Value |
|---|---|
| Seed | `1`; repeats `2`/`3` specified, not executed |
| Ruleset | `standard` (prompt default). Source note: `resolveRunConfig` resolves `realism_v1` |
| Opening scenario | canonical; only `H-001` layer seeded, so dogs are bought |
| Observability / detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365; 730 for multi-year working-dog/predation carry-over |

No runtime probe was authorized.

## Evidence classes

**source-verified**, **committed-artifact**, **runtime-probed: none**, **historical**.
A helper without a caller is not credited.

## Overall verdict

**Partially functional.** Technical support: **partial**. Economic support: **partial**.

Strengths (source-verified): walk freshness, health floor and fail-closed yard siting are one
authority (`src/farmbench/engine/species-husbandry.ts#guardianWalkReduction`: 0.55 ceiling,
30-day freshness, 40% health floor, unsecured/unshaded/waterless yard -> 0);
`assignGuardian` rejects a dead, unhealthy or stale-walked dog
(`src/farmbench/engine/predation.ts#assignGuardian`); a kill clears the walk stamp
(`#withoutGuardianWalkStamp` in the mortality path); bite liability is posted once and capped
(`src/farmbench/engine/wellbeing-system.ts#guardianDogBiteProbability`,
`#guardianDogLiabilityCents`, `#postGuardianDogLiability` called from the walk chore);
disposal and deadstock refusal are explicit.

Gap: the same dog can be linked to several protected herds because `assignGuardian` checks only
the target herd's `guardianHerdIds`, never other herds' (GD-01). No runtime season was executed,
so gate 10 is not verified.

## Coverage caveats

- No runtime evidence; seeded predation and bite draws are not claimed.
- Prior guardian-dog audit findings are historical leads only.
