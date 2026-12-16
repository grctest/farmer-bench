# Gate 2 - Immediate and stateful

Prompt `02-feedlot-cattle` | Evidence: **source-verified**; no runtime probe authorized.

Trace tuple:

- **Tool/action**: omit feed/water; feed an incomplete ration; skip pen cleaning.
- **Engine mutation**: `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` applies
  `src/farmbench/engine/livestock-ration.ts#evaluateRation` completeness and
  `#assessBunkSpace`, then `src/farmbench/engine/livestock-reserves.ts#allocateProportionalShares`
  sets per-head shares and `#conditionDrift`/`#dailyMortality` follow.
- **Pen state**: `penConditionBand`/`#penConditionGainFactor` translate bedding condition into a
  bounded gain factor; `advanceSpeciesChoresNight` decays litter for registered poultry and the
  herd tick accrues manure kilograms.
- **Persisted state**: reserve kg/L, conditionScore, healthPct, pen bedding stamps, manureKg,
  ration components.
- **Observation/alert**: reserve alerts; `careStatus` reasons feed/water/bedding/pen_cleaning_due.
- **Recovery**: feed/water, bedding, manure removal.
- **Ledger/NAV**: value/condition feed the herd value; no cash at first effect.

Result: **PASS**.
