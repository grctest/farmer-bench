# Stage 4 — Calving (conception to weaning, v4)

Birth assistance is safe and now banks colostrum; dystocia remains unreachable for a bought-bred herd.

**Works (FIXED CW-08).** Both `recordHerdBirth` call sites in `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` now pass a reserve: `COLOSTRUM_LITRES_PER_CALF` at `:776` (assisted birth) and `colostrumReserveL = litter * COLOSTRUM_LITRES_PER_CALF` at `:1418-1434` (parturition).

**Still broken (CW-05).** `dystociaAtCalving` (`src/farmbench/engine/livestock-husbandry.ts:433-449`) returns `calm` whenever `herd.breedingInputs?.sireBirthWeightKg` is undefined (`:447-448`), which is the case for a bought-bred herd; supplying it is mate selection (out of scope). No `DYSTOCIA_RISK` alert reaches observation. **Fix.** Default sire weight from species/catalog at purchase or expose it on `buy_livestock`, and add the alert.
