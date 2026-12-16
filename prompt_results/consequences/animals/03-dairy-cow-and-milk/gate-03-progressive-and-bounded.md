# Gate 3 - Progressive and bounded

Prompt `03-dairy-cow-and-milk` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Trigger**: repeated missed sessions, untreated mastitis, failed cooler through warm nights,
  milk held too long.
- **Engine mutation**: `src/farmbench/engine/dairy-operations.ts#missedMilkingFactor`
  (`max(0, 1 - missed*0.15)`, cap 3 sessions), `#mastitisSccUplift`
  (`MASTITIS_RISK_SCC_UPLIFT_CAP` 600), `#nextTankTempC` (passive leak `TANK_PASSIVE_CONDUCTIVITY`
  0.12/degree, recovery 1.5 C/tick, failure rise 3 C/tick, ambient 20 C cap),
  `#tankDumpShare` (graded 4..9 C, clamp 0..1), `#milkSpoilageShare` (warmth x hours/12, clamp 1).
- **Persisted**: SCC, mastitis, tank temp, dump share, lot quality.
- **Observation**: `tankDumpNotice` at dump > 0, `bulkTankObservation.dumpShare`.
- **Recovery**: paid cooler service (`COOLER_SERVICE_COST_CENTS` 4500), cool tank
  (`COOL_TANK_COST_CENTS` 900), treat mastitis with withdrawal.
- **Ledger/NAV**: dump reduces payable; full dump refuses the sale.

Result: **PASS**.
