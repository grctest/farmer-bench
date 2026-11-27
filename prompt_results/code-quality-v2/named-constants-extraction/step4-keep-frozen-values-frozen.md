# Step 4 — Keep frozen values frozen

Frozen values are part of run identity and golden comparability
(`lat.md/design-decisions.md#Hash order`, `#Comparability contracts`). They are
named in their owning modules and must keep **exact** values and formulas.
This audit proposes zero numeric changes.

| Frozen value | Exact value | Owner | Rule |
|---|---|---|---|
| `DAYS_PER_CROP_YEAR` | 365 | `core/calendar.ts:12` | No leap day; clock horizon |
| `PHASES_PER_DAY` | 4 | `core/calendar.ts:21` | Clock owns the four phase boundaries |
| `TICKS_PER_CROP_YEAR` | 1460 (=365×4) | `core/calendar.ts:30` | Tick-addressed evidence |
| `GRID_TICKS_PER_YEAR` | alias of above | `engine/spatial/grid-tick.ts:116` | Published spatial symbol; keep as alias |
| `PHASE_WINDOWS` | morning/afternoon/evening interactive, night 0 rounds | `engine/clock.ts:20` | Phase windows; do not re-inline |
| `CANONICAL_SYSTEM_ORDER` | fixed slot order | `engine/tick.ts:26` | Hash order; do not reorder |
| Night finance order | subsystem order = hash order | `engine/finance-system.ts#createFinanceSystem` | Reordering requires golden review |
| `RNG_STREAMS` | closed stream set | `core/rng.ts:7` | Seed isolation |
| `ERROR_CODES` / `CANONICAL_TOOL_ERROR_CODES` | closed sets | `core/errors.ts`, `tools/tool-codes.ts:31` | Already named; never re-inline |
| Daylight model | tilt 23.44°, offset 81 d, 24 h, 7 d/week, clamps −1/1 | `core/calendar.ts:51-72` | Named in this pass; keep exact |
| Convective extent / solar floor | 10_000 m, 2 MJ/m²/day | `engine/weather.ts:277,307` | Named in this pass; keep exact |
| `REFERENCE_CROP_YEAR_DAYS` | alias of `DAYS_PER_CROP_YEAR` | `validity/gates.ts:12` | Positive alias pattern |
| Catalog anchors | `estimate`/`low` provenance | `catalog/data/**`, `catalog/provisional.ts` | Never promote to truth |

## Guardrails observed

1. No literal was "rounded" or "improved": `CLEAR_SKY_SOLAR_MEAN_MJ = 8 + 24 / Math.PI`
   at `weather.ts:299` is algebraically the prior `8 + 12 * mean(sin)` and was
   left exactly as written.
2. No two similar-looking constants were merged: one-based vs zero-based day
   ordinals, `0.25`/`0.5`/`0.7`/`0.4` apiary gates, soft `25` vs hard `40` wind
   bounds, and `WINTER_RISK_MITE_THRESHOLD` vs `MITE_HEALTH_DEBIT_THRESHOLD`
   remain distinct (NCE-04/05/03).
3. No architecture-boundary relocation: core is a leaf, so `catalog → core`
   imports for calendar constants do not create a cycle; this must be verified
   with `bun run cycles` when implemented.
4. Catalog JSON (`catalog/data/**`) was read only to confirm provenance blocks;
   no data file is part of any proposed fix.
5. The stray `agronomy.ts.new` (NCE-08) is not treated as an owner and is not
   used as evidence for any value; it is only a removal candidate.
