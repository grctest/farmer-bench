# Gate 2 — Immediate and stateful

Verdict: **Partial** (grazing and wool state verified; health settlement unreadable).

| Trace field | Value |
|---|---|
| Handler | `grazing.ts#grazePaddock` (:243); `animal-enterprises.ts#shearWool` (:268). |
| Engine mutation | graze: `forageKgHa` down, `restDays:0`, `residualCm` down, `parasiteLoad += 0.05*days` (:293-303); shear: adds `WOOL-<year>-<herd>` lot and stamps `woolLastShearYearIndex` (:293-314). |
| Persisted state | `PaddockState` (forage, ceiling, rest, residual, parasite), `HerdState.woolLastShearYearIndex`, `inventory[]` wool lot. |
| Health settlement | `livestock-tick.ts#advanceHerdForTick` (:729) / `#settleMortality` (1215-1539) not re-read → **not verified**. |
| Copper | `applyMineralTick` (:134) writes dose stamps → `copperAttributionDisclosure` (per lat). Constants verified (:81-113). |
| Observation | `speciesChoreAlerts` (:657). |
| Evidence class | **source-verified** for grazing/wool; **not verified** for health/copper mutation. |
