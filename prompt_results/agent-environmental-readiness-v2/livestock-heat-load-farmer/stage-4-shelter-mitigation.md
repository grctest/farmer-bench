# Stage 4 — Shelter mitigation

**Verdict: Mortality relief is universal; intake recovery is not.**

## Design intent

`lat.md/environmental-systems.md#Worker safety` / `lat.md/livestock-systems.md#Welfare and husbandry` expect shade and cooling to cut thermal load across the herd.

## What works

- [source-verified] `shelterThermalRelief` (`livestock-ration.ts:963-1004`) publishes heat/cold factors; `mitigateThermalLoad` (`:861-889`) cuts thermal health penalty and mortality for any sheltered herd.

## What is broken or missing for the agent

- [source-verified] `livestock-husbandry.ts:222-237` applies `dairyShelter.heatFactor` intake recovery only for `speciesId === 'dairy_cow'` and shear relief only for sheep (M3). A beef herd in a barn pays full appetite loss while still getting mortality relief — the two paths disagree.
- [source-verified] Heat notices appended at `:244-248` can be dropped by `notices.slice(0, 3)` at `:577` (M2).

## How to fix

- Generalise intake recovery to any `shelterThermalRelief(...).applied === true` with a species-specific share; prioritise heat/cold notices before the slice or remove it.

## Renewal (current source)

Stage is partial: `shelterThermalRelief`/`mitigateThermalLoad` give universal mortality relief, but intake recovery remains dairy/sheep-specific (`livestock-husbandry.ts:288-292`) (F2), and `notices.slice(0, 3)` at `:580` can drop heat warnings (F1).
