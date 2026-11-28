# Stage 6 — Zero wage

Does an unavailable owner earn nothing from `offFarmWageCents` even if hours are supplied?

## Intent (docs)

`lat.md/enterprise-economics.md#Ancillary income`: "an injured or ill owner stops the off-farm wage".

## Source-verified

- `src/farmbench/engine/ancillary-income.ts#offFarmWageCents:98-107` returns 0 when `ownerAvailable === false`. **[source-verified]**
- Live caller: `finance.ts#record_ancillary_income:2117-2121` passes `ownerAvailable`, so the wage term is zeroed on the real path. **[source-verified]**

## Runtime probe (seed 1) — [runtime-probed]

`offFarmWageCents(10, 5000, false) → 0`.

## Verdict

**Works for wages.** The helper zero branch is redundant on the wage-only path because the tool refuses first (F4, Low), but the arithmetic contract holds.
