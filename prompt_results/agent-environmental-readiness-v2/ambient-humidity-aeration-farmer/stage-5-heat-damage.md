# Stage 5 — Heat damage (ambient-humidity aeration farmer)

## Design intent

`lat.md/crops.md#Yield and harvest` and `lat.md/marketing-channels.md#Elevator and freight` treat grade as a settlement input; the persona avoids high dryer temperatures to prevent stress-crack dockage.

## Exposed / reachable / functional — wired and working

- `heatDamageShare` (`src/farmbench/engine/drying.ts#heatDamageShare:741-753`) returns 0 at `dryingTempC <= 60` or zero exposure, otherwise scales `(T-60)/40 × wetness × hours × 0.05` into [0,1].
- It has live callers: `dryingHeatShare` (`tools/registry/infrastructure.ts#dryingHeatShare:59-69`) calls it and is invoked by the `dry_batch` branch at `tools/registry/storage.ts:453-458`. When `heatShare > 0`, the handler reduces `valueCents` by `(1 - heatShare)`, stamps `grade: 'heat_damaged'` and stores `heatDamageShare` on the lot (`storage.ts:459-469`); the same share is echoed in result data (`:528`). The capacity-limited branch regrades by moisture but does not apply heat damage to the overflow portion (`:592-598`).
- `dryingTempC` and `exposureHours` are expressible in the generated schema (`input-schema-fallbacks.json tools.manage_storage`; `input-schema-fallbacks.ts:97-98,548,577`), so a schema-conformant agent can choose to over-dry and suffer the consequence.

## Broken / missing for an AI agent

- `GRADE_DISCOUNTS` (`src/farmbench/engine/market-sale-paths.ts:22-37`) has **no `heat_damaged` key**, so `gradeDiscountRate` falls to `DEFAULT_GRADE_DISCOUNT = 0.05` (`:39-45`). The sale price is floored at the grade-adjusted market price (`settledLotPriceCents:154-184`), so the heat-damaged lot gets a flat 5% haircut in addition to the direct `valueCents` cut — but the 5% is a generic "slightly suspect" default, not a published heat-damage band, and the two deductions can double-count or under-count depending on the market price.
- `storageValueCents` (`drying.ts#storageValueCents:807-855`), the helper expressly designed to price shrink + heat damage + storage cost into a net value, has **no caller** in `src/`. The live path uses the simpler lot-value repricing instead, so the intended damage accounting is not the one that settles (Medium; see findings).
- No heat-damage alert or `enablingTool` hint tells the agent that `dryingTempC > 60` is dangerous before it acts.

## How to fix

Add an explicit `heat_damaged` discount band to `GRADE_DISCOUNTS` calibrated against `heatDamageShare` (or route the share through `storageValueCents` at settlement and stop stamping a grade that lacks a published rate); apply the same share in the capacity-limited branch; add a seed-locked hot-vs-cool counterfactual asserting lower revenue/NAV for the hot-dried lot.
