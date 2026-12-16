# Gate 2 - Immediate and stateful

Prompt `03-dairy-cow-and-milk` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Tool/action**: skip a milking session; skip bedding; hold milk.
- **Engine mutation**: `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` increments
  `missedMilkings`, runs `mastitisRiskFromMissedMilking` (adds at most one case plus capped SCC
  uplift), `mastitisRiskFromBedding` (bounded pressure multiplier), decays SCC by 0.75 when no
  mastitis, and applies `dairyTankTick`.
- **Persisted state**: `missedMilkings`, `scc`, `mastitis`, `tankTempC`, `lactationDay`,
  `lastMilkYear/Day`, `lastMilkingOrdinal`, `milkingsToday`, treatment records.
- **Observation**: tank dump notice (`WARM_TANK`/`COOLER_FAILURE`), SCC and grade readouts.
- **Recovery**: resume milking, treat, service cooler.
- **Ledger/NAV**: yield loss reduces milk revenue; treatment posts cash.

Result: **PASS**.
