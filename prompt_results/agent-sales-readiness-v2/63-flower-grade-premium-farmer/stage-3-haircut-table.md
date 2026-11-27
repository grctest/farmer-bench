# Stage 3 — Published haircut table

Intent: `GRADE_DISCOUNTS`/`CANONICAL_GRADE_DISCOUNTS` must contain real florist haircuts rather than silently defaulting all four grades to 5% (`lat.md/catalog-domains#Products, markets, and finance`, `lat.md/flowers#Quality, storage, and postharvest`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable (injected `EIO`). **Runtime-probed pure helper (succeeded, no ledger):** direct bun execution of `grade-discounts.ts` printed `{"sameObject":true,"florist":[["florist_a",0],["florist_b",0.08],["florist_c",0.22],["cull",0.65]],"default":0.05}`. This is not a dispatcher probe.

**Source symbols inspected:** `GRADE_DISCOUNTS` (`engine/grade-discounts.ts:21-65`), `DEFAULT_GRADE_DISCOUNT` (`:73`), `CANONICAL_GRADE_DISCOUNTS` (`:82-83`), alias in `engine/market-sale-paths.ts:128-137`, `gradeDiscountRate` (`:139-142`), runtime probe above.

- The suspected "all four florist grades fall to 5%" seam is **false**. Keys are present with a strict ladder 0 / 0.08 / 0.22 / 0.65; the runtime probe also confirmed the canonical alias is the identical object.
- `gradeDiscountRate` only uses `DEFAULT_GRADE_DISCOUNT` for genuinely unknown grades (e.g. `*_downgraded`, `marketing-channels#Specialty contracts`), which is the intended defensive floor.
- `GRADE_MULTIPLIERS` is derived from the same table (`market-sale-paths.ts:305-313`), so no parallel copy can drift.

**Verdict:** `works` — haircut ladder is live and verified at runtime.

**Findings:** F-01 (stale comment claiming the forwarded table omits ornamentals).
