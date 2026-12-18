# Stage 3 - Published haircut table

- Status: **works** (single canonical table, all four florist rungs present); provenance note F63-12.
- Fixed seed: `--seed 1` (pure table read, no RNG).
- Observed ledger delta: none (read-only); the table is what later settlement uses.
- Source symbols inspected: `grade-discounts.ts#GRADE_DISCOUNTS` (15-67), florist rows (63-66), `#DEFAULT_GRADE_DISCOUNT` (75), `#CANONICAL_GRADE_DISCOUNTS` (84-85), `#worstGrade` (93-107), `market-sale-paths.ts#GRADE_DISCOUNTS` (367-368), `#gradeDiscountFromPriceCents` (384-390), `#qualityAdjustedPriceCents` (397-405), `#GRADE_MULTIPLIERS` (729-737), `#gradeMultiplier` (744-748), `elevator.ts` forwarding (5-7, 315-338), `quotes.ts#get_quality_schedule` (368-422).

## Probe command

```sh
cd /workspace/farmer-bench && bun -e "
import { GRADE_DISCOUNTS, CANONICAL_GRADE_DISCOUNTS, DEFAULT_GRADE_DISCOUNT } from './src/farmbench/engine/grade-discounts.ts';
import { GRADE_DISCOUNTS as SALE_TABLE, GRADE_MULTIPLIERS, gradeMultiplier } from './src/farmbench/engine/market-sale-paths.ts';
console.log(JSON.stringify({ florist_a: GRADE_DISCOUNTS.florist_a, florist_b: GRADE_DISCOUNTS.florist_b, florist_c: GRADE_DISCOUNTS.florist_c, cull: GRADE_DISCOUNTS.cull, default: DEFAULT_GRADE_DISCOUNT, sameObject: CANONICAL_GRADE_DISCOUNTS === GRADE_DISCOUNTS && SALE_TABLE === GRADE_DISCOUNTS, mult: { a: GRADE_MULTIPLIERS.florist_a, b: GRADE_MULTIPLIERS.florist_b, c: GRADE_MULTIPLIERS.florist_c, cull: GRADE_MULTIPLIERS.cull }, unknown: gradeMultiplier('florist_d'), neutral: gradeMultiplier(undefined) }));
"
```

Observed: `{"florist_a":0,"florist_b":0.08,"florist_c":0.22,"cull":0.65,"default":0.05,"sameObject":true,"mult":{"a":1,"b":0.92,"c":0.78,"cull":0.35},"unknown":0.95,"neutral":1}`.

## What works

- All four emitted flower grades have real haircuts (0 / 0.08 / 0.22 / 0.65) - none silently falls to `DEFAULT_GRADE_DISCOUNT`.
- `CANONICAL_GRADE_DISCOUNTS` and `market-sale-paths.GRADE_DISCOUNTS` are the same object as `GRADE_DISCOUNTS` (identity, not copies), and `elevator.ts#gradeDiscountTableCents` treats the table as default-only. There is no parallel grade table to drift.
- `GRADE_MULTIPLIERS` is derived from the canonical table, and `gradeMultiplier` gives an unknown grade `1 - default = 0.95` (a haircut, never a neutral 1 or a premium) while a missing grade is neutral 1.
- `get_quality_schedule` publishes the complete table to the agent.

## What is broken for an AI agent

- **Provenance is comment-only.** The four flower haircuts are engine literals tagged "provisional" in a comment; no `PROVISIONAL_REGISTER` row, no `SOURCE_REGISTER` binding, no calibration band exists for them (the only flower constant registered is `flowering-heat-threshold-c`). An agent (or reviewer) cannot tell from any published artifact that these numbers are uncalibrated estimates.
- **Unknown-grade default is an upgrade for low grades.** 0.05 is smaller than `florist_c` (0.22) and `cull` (0.65). Any suffixed or unknown flower-like grade - e.g. `cull_downgraded` produced by `contaminationDowngrade` at the specialty outlet - is priced *better* than the grade it came from.

## Fix

- Add a provisional-register row and source-register binding for `flower-grade-discounts` (values 0/0.08/0.22/0.65), plus a calibration band, so the ladder's provenance is machine-readable.
- Make the unknown-grade fallback fail closed for grade families: if the string starts with `florist_` or is `cull`, resolve to the worst known flower rung (`cull`) rather than the generic 5% default; alternatively strip known suffixes before lookup in `gradeDiscountRate`.
