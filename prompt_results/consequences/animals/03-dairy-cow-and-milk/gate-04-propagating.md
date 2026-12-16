# Gate 4 - Propagating

Prompt `03-dairy-cow-and-milk` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Trigger**: one mastitic or HPAI cow; a dirty bulk tank; a failed cooler.
- **Engine mutation**: `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` lifts herd SCC
  for udder-relevant disease and outstanding treatment courses; `#headWeightedTankTempC` weights
  every herd drawing the tank by head, so one warm herd raises the lot temperature.
- **Spread paths**: commingled tank -> all herds' milk; HPAI hold -> whole lot
  (`src/farmbench/engine/livestock-reportable.ts#applyDairyHpaiMilkHold`);
  calf/cull outlets share the same herd health truth; shared crew/milkhouse capacity.
- **Persisted**: SCC, hold ticks, tank temp, treatments.
- **Observation**: `milkHoldStatus`, tank observation.
- **Recovery**: treat, isolate, clean tank, service cooler.
- **Buyer gate**: the worst settled lot gates the sale, so a clean lot cannot shield a high-SCC lot.

Result: **PASS**.
