# Gate 2 - Immediate and stateful

Prompt `07-swine` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Tool/action**: withhold feed/water, overstock, abrupt ration change, neglect sow/piglets.
- **Engine mutation**: `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` sets reserve
  shares, applies `conditionDrift`/`dailyMortality`, sow gestation, and the swine manure handling
  wage; `src/farmbench/engine/livestock-husbandry.ts` applies `assessCreepZone` and
  `assessColdWetNewborn` into discipline.
- **Persisted**: reserves, condition, health, ration stamp, manure kg, piglet condition,
  mortality debt.
- **Observation**: ration status, care reasons, reserve alerts.
- **Recovery**: feed/water, thinning, creep heat.
- **Ledger/NAV**: feed/labour cost; herd value.

Result: **PASS**.
