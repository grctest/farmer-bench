# Stage 3 - Published haircut table

Do `GRADE_DISCOUNTS` / `CANONICAL_GRADE_DISCOUNTS` contain real florist_a/b/c/cull
haircuts, or do all four fall to `DEFAULT_GRADE_DISCOUNT`?

- Probe command (intended): `bun run farmbench smoke --seed 1`, sell one lot of each
  florist grade and compare settled price per bunch.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only).

## Source symbols inspected

- `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` :21-65 (flower block
  :58-64), `#DEFAULT_GRADE_DISCOUNT` :73, `#CANONICAL_GRADE_DISCOUNTS` :82-83,
  `#worstGrade` :91-104.
- `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS` :368-369,
  `#DEFAULT_GRADE_DISCOUNT` :377, `#qualityAdjustedPriceCents` :398-406,
  `#gradeDiscountFromPriceCents` :385-391, `#GRADE_MULTIPLIERS` :725-733,
  `#gradeMultiplier` :740-744.
- `src/farmbench/engine/flower-contract.ts#FLOWER_GRADES` :33-38.

## Verdict: works

The prompt's suspected seam is stale: the canonical table now contains all four grades:

| key | rate |
| --- | --- |
| `florist_a` | 0 |
| `florist_b` | 0.08 |
| `florist_c` | 0.22 |
| `cull` | 0.65 |

- `CANONICAL_GRADE_DISCOUNTS` is the same object as `GRADE_DISCOUNTS`, and
  `market-sale-paths` forwards the binding rather than restating it - no second table.
- `GRADE_MULTIPLIERS` is derived from the same table by `Object.fromEntries`, so the
  multiplier view cannot drift from the haircut view.
- The ladder is monotonic (0 < 0.08 < 0.22 < 0.65) and `FLOWER_GRADES` uses the same
  labels (`cull`, not `florist_cull`).

Remaining: `cull` is a shared generic key, not namespaced to flowers (F63-05), and an
unknown flower-like label still silently takes the 5% default (F63-06).

Fix: none needed for the four keys; consider `florist_cull` as an alias with provenance.

Findings: F63-05, F63-06.
