# Stage 6 — Settlement

See [README.md](README.md). This stage asks whether field-specific hail losses flow into harvested bushels, revenue, and claims. **This stage works.**

## What works

- The hail quality factor feeds `physicalQuality` (`agronomy.ts:973-1003`) → `advanceFieldCrop` `physicalQuality` (`:1210`) → `cumulativeQuality`. [[lat.md/crops#Yield and harvest]]
- Harvest settlement derives biological yield from `yieldPotentialPerAcre × cumulativeQuality` (`src/farmbench/engine/crop-completion.ts`, `biologicalYield` near `:786-788` in prior trace; current file keeps the potential×quality fold), then grades/drys into an inventory lot via `src/farmbench/engine/harvest.ts#harvestToInventory`.
- The sale path prices graded lots through `src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents`, so hail-degraded quality reaches cash and [[lat.md/scoring#NAV and outcomes]] `scoreFarmRun`. Seed-2/3 reference profit is +883,993 / +1,511,275 cents (`docs/reference/scripted-year-baseline.json`).
- Failed stands carry `deathCause:'hail'` durably (`agronomy.ts:1123-1136`), so a replant or a claim has an auditable cause.
- Insurance indemnity settles from realized yield at Night (`finance/insurance-night.ts#insuranceSettlementNight`), so hail-reduced yield can trigger a payment.

## What is broken / missing for an agent

- Settlement is real but **not field-differentiated** (stage 3): the same 0.7 intensity is applied to every field, so the revenue delta between a shielded and an exposed field is zero.
- Claims cannot attribute loss to a field or to hail (stage 5), so "any claims" are policy-wide shortfall payments, not hail-attributed indemnities.

## How to fix

No settlement-plumbing change is required; once the [stage-3](stage-3-per-field-intensity.md) floor is removed, add a seeded assertion that two identical fields at different swath positions produce different harvested bushels, lot grades, and terminal NAV, and that a hail-attributed claim sizes from the damaged field's realized yield.
