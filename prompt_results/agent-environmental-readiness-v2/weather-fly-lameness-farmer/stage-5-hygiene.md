# Stage 5 — Hygiene (weather–fly–lameness)

## Intent

`lat.md/community-welfare.md#Housing and pasture` intends barn hygiene to limit health penalties, and the prompt explicitly asks whether `checkBarnHygiene` feeds husbandry/lameness penalties.

## Verified implementation

- `checkBarnHygiene` (`engine/predation.ts:554-589`) is a paid mutation writing `beddingConditionPct`/pest state, reachable through `manage_predation` (`tools/registry/predation.ts:131`). `source-verified`.
- That state reaches `predationIntroductionMultiplier(herd)` (`predation.ts:718`) which the nightly tick consumes for **disease** (`livestock-tick.ts:906`). `source-verified`.
- It does **not** reach `programmePenalties` lameness (`livestock-husbandry.ts:822-836`), which reads only `footbathOrdinalFor`, nor `predationRisk` (`predation.ts:364-421`), which reads controls, guardians, disposal and carcasses but not bedding/pests. `source-verified`.

## Verdict

**Partial / misleading.** An agent buying hygiene expects fewer lameness losses and fewer kills, but gets only a disease-multiplier benefit. This is finding **F3** (MEDIUM) here (and the sibling seasonal-predation audit's F3).

## Fix

Add a bounded hygiene factor from `beddingConditionPct` to the wet-month footbath term, and/or document hygiene as disease-only in `lat.md/community-welfare.md#Housing and pasture`.
