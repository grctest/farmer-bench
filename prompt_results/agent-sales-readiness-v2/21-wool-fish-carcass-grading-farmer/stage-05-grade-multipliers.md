# Stage 5 - Grade multipliers

Check `gradeMultiplier` and `GRADE_MULTIPLIERS`; are they consumed by animal-product sales?

## Evidence matrix

| Item | Value | Source | Evidence |
|---|---|---|---|
| Table | built from canonical `GRADE_DISCOUNTS` | `src/farmbench/engine/market-sale-paths.ts:725-733` | source-verified |
| Helper | bounded 0.25..1.5, unknown grade neutral | `src/farmbench/engine/market-sale-paths.ts:736-740` | source-verified |
| Beef carcass | `gradeMultiplier(carcassGrade)` | `src/farmbench/tools/registry/markets.ts:1579` | source-verified |
| Pork / broiler / lamb | `gradeMultiplier(swineGrade/broilerGrade/sheepGrade)` | `src/farmbench/tools/registry/markets.ts:1584`, `:1592`, `:1599` | source-verified |
| Wool | `gradeMultiplier(woolGrade)` | `src/farmbench/engine/animal-enterprises.ts:288`; `src/farmbench/tools/registry/animal-care.ts:637` | source-verified |
| Product lots | lot grade -> quality multiplier | `src/farmbench/tools/livestock/registry-livestock-sales.ts:559-574` | source-verified |
| Fish | separate `FISH_GRADE_MULTIPLIER` | `src/farmbench/engine/animal-enterprises.ts:1367`, `:1627` | source-verified |

## Trace

The shared table is consumed by carcass, wool and livestock-product sales. Carcass grades are
derived from persisted herd state and a caller `grade`/`gradeMultiplier` argument is ignored
(`markets.ts:1612-1622`). Fish deliberately uses its own table.

## Verdict

Fully functional. One documentation divergence: fish does not share the table (F21-3).
