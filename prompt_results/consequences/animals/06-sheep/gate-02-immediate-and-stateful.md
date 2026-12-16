# Gate 2 - Immediate and stateful

Prompt `06-sheep` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Tool/action**: skip grazing rest, skip hoof/parasite chores, feed cattle mineral, skip shear.
- **Engine mutation**: `src/farmbench/engine/grazing.ts#grazePaddock` debits standing forage and
  raises parasite load (`PARASITE_GAIN_PER_GRAZE_DAY` 0.05); `#restPaddockGrowth` decays it;
  `src/farmbench/engine/livestock-nutrition.ts#applyMineralTick` stamps copper doses and can call
  `#applyCopperPoisoning`; `advanceHerdForTick` updates health/condition.
- **Persisted**: parasite load, dose stamps, withdrawal treatment, wool shear year, health.
- **Observation**: chore alerts, copper outcome, condition trend.
- **Recovery**: rest, checks, mineral switch, vet, shear.
- **Ledger/NAV**: copper vet cost, mortality write-off, wool value.

Result: **PASS**.
