# Gate 5 — Persistent

**Verdict: pass for health, care, copper, quarantine, shear and debt; partial for wool grade history (source-verified).**

## What survives a tick, phase and crop-year boundary

| State | Carrier | Year-boundary behaviour | Source |
|---|---|---|---|
| Health, condition, weight | `HerdState.healthPct/conditionScore/avgWeightKg` | absolute values, no year reset | `livestock-tick.ts#finalizeHerdTick` |
| Care ages | `care.lastFed*/lastWaterCheck*/lastBedding*/lastVet*/lastInspection*/lastShear*` + `yearIndex` | compared by absolute ordinal `yearIndex*365+day`, so they do not reset at rollover | `care.ts#clockOrdinal`, `#careStatus` |
| Mineral reserve and deficiency flags | `minerals.inventoryKg/deficiencyFlags/lastSupplemented*` | persists; consumed by `applyMineralTick` | `livestock-nutrition.ts#applyMineralTick` |
| Copper stamps and withdrawal | `copperDoseStamps[]` (last 16), `treatments[]`, per-head `withdrawalUntil*` | stamps are `lot:year-day` keys; withdrawal is a tick/ordinal horizon | `livestock-nutrition.ts#copperDoseStampKey`, `#copperWithdrawalUntilDay` |
| Quarantine | `disease.quarantined`, `quarantineUntilDay`, material-vector markers | day-ordinal comparisons | `livestock-sale-gate.ts#livestockSaleGate` |
| Disease / clinical sickness | `disease`, `clinicalSick` | persists until recovery/clearance | `livestock-health.ts#deriveClinicalSick` |
| Parasite programme | `parasiteProgramme.*` | persists across years; FEC/stamps compared to current ordinal | `livestock-husbandry.ts#programmePenalties` |
| Mortality debt | `tickMortalityDebt` | clamped fractional carry | `livestock-tick-helpers.ts#settleMortality` |
| Predation history / controls | `predation.events[]`, `controls[]`, guardian ids, bedding/pests | retained up to caps; control efficacy decays over 730 days | `predation.ts` |
| Paddock state | `paddocks[]` forage/ceiling/rest/parasite | rest clock advances nightly; no seasonal reset | `grazing.ts#advancePaddocksNight` |
| Wool clip | `WOOL-<yearIndex>-<herdId>` inventory lot; `woolLastShearYearIndex` | the shear gate is per crop year, so an unshorn year is visible as an older shear stamp and a lower fleece band | `livestock-husbandry.ts#applyWoolClip`, `#fleeceConditionGrade` |

## Weak points

- **Wool grade history is not persisted as history.** The lot stores one grade at shearing;
  there is no per-lot storage-quality record and no later re-grade, so a wet or dirty clip
  keeps its shear-day grade indefinitely (`animal-enterprises.ts#shearWool`,
  `livestock-husbandry.ts#applyWoolClip`). Finding F-02.
- A culled/replaced ewe does not launder the flock's disease or copper record because both
  live on the herd, and a herd swap migrates health stamps
  (`livestock-movements.ts#migrateHerdHealthStamps`); however if the whole herd is sold and
  a new herd bought, the new `HerdState` starts clean, which is lawful (new animals) but
  means flock-level history does not follow the enterprise id.
- A copper-treated animal sold and replaced does not carry its withdrawal into the new
  purchase; the sale gate blocks the treated animal's sale instead, which is the correct
  fail-closed direction.

Evidence class: source-verified; no 365/730-day run was executed.
