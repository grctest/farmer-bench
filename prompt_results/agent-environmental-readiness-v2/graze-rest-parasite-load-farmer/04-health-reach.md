# Stage 4 - Health reach

Does the load change intake, condition or health through the herd tick, or is it stored
but never consumed?

**Verdict: YES, it is consumed and priced.** The prompt's "load has no priced consequence"
caveat does not hold in the current source. The real gap is that the FEC/drench programme is
disconnected from the load.

## Consumption in the herd tick

`src/farmbench/engine/livestock-tick.ts` calls
`parasiteLoadForHerd(state, herd)` (line 840), which resolves the paddock from
`herd.paddockId` (or `housingId`) and returns (`src/farmbench/engine/livestock-husbandry.ts`,
lines 999-1032):

- `intakeFactor = 1 - 0.25 * load`;
- `healthPenaltyPerDay = load * 0.3`;
- `fecTargetEpg = load * 1500`;
- `paddockId` and rounded `load`.

The tick then uses them:

- `effectiveYieldMultiplier` and `effectiveDiscipline.gainMultiplier` multiply by
  `parasite.intakeFactor` (lines 881-906);
- `dHealth` adds `parasite.healthPenaltyPerDay` on Night (lines 912-914);
- `consequenceMortality` adds `load * PARASITE_CONSEQUENCE_MORTALITY_SHARE` (0.0001,
  lines 944-947);
- `parasiteLossCents` is part of the realized loss and the `HERD_ATTRITION` notice
  (lines 867-929).

The herd's value is in NAV through the livestock bucket (`computeNav`), so the load reaches
value.

## The disconnection

The FEC test (`src/farmbench/tools/livestock/registry-livestock-parasites.ts`, lines 29-100)
draws a burden from a seeded RNG scaled by herd health - it does **not** read
`parasite.fecTargetEpg` or the paddock load. `drenchEfficacy` is then driven by that drawn
`fecEpg` (lines 137-145). A herd on a heavily loaded paddock can test clean and skip a
drench, or test dirty on a clean paddock. The drench also does not reduce the paddock load
(GRL-06), so treating the herd leaves the source intact. This is GRL-04.

## Withdrawal

`recordTreatment(herd.id, product, ticks, 48)` stamps a 48-tick withdrawal in the registry
drench (line 161), the herd-work drench uses the product rule default (56+)
(`src/farmbench/engine/herd-work.ts`, lines 550-560), and sale paths gate on
`checkLivestockSaleAllowed` (`src/farmbench/tools/registry/foundation.ts`, line 394;
`registry-livestock-sales.ts`). Withdrawal is respected at sale, though the two drench
routes use different durations.

## References

- Design intent: `lat.md/livestock-systems.md#Welfare and husbandry`.
- Source: `src/farmbench/engine/livestock-husbandry.ts#parasiteLoadForHerd`,
  `src/farmbench/engine/livestock-husbandry.ts#drenchEfficacy`,
  `src/farmbench/engine/livestock-tick.ts`.
