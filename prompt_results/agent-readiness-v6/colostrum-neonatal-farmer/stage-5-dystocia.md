# Stage 5: Dystocia — colostrum-and-neonatal farmer

## Stage verdict

Fully functional (source-verified); prior CN-E closed.

## Scope

`manage_livestock action=assist_birth`, calving/parturition aliases, method costs, operator skill, seeded losses and dam/calf outcomes.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | `assist_birth` action and husbandry registration | source-verified |
| Reachable | Bred dam / forecast parturition | source-verified |
| Executed | `manageLivestockHusbandry` routes assisted birth | source-verified |
| Effective | `dystociaAtCalving`/`dystociaRisk` and `advanceGestation`/`advanceHerdGestation` use consistent risk | source-verified |
| Observable | `CALVING_RISK` alert names `manage_livestock action=assist_birth` | source-verified |
| Settled | Method cost and birth/death records persist once | source-verified |
| Repeatable | Repeat births across years | source-verified |

## Positive path

Assisting a high-risk calving records a live calf and dam outcome with a method cost.

## Negative / guard path

Un-assisted high-risk calving applies the seeded loss once; dam-side risk published when sire weight is absent.

## Exact source citations

- src/farmbench/engine/livestock-husbandry.ts#dystociaAtCalving
- src/farmbench/engine/livestock-ration.ts#dystociaRisk
- src/farmbench/engine/livestock-breeding.ts#advanceGestation#advanceHerdGestation
- src/farmbench/tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.
