# Stage 3 — Nectar desiccation (drought-heat at bloom)

**Intent.** A dry regime should cut honey gain toward zero by desiccating nectar (`lat.md/livestock.md#Apiary`, `lat.md/enterprise-economics.md#Apiary quality`).

**Source-verified chain.** `bees.ts#createApiarySystem:908-918` derives `droughtSeverity`: active `drought` event → 0.8, `climate.regime.kind === 'drought'` → 0.6, else a ≥14-day zero-precip streak → `min(0.7, dryStreakDays/30)`. That value enters `forageIndex` (`apiary-quality.ts#forageIndex:358`) at `bees.ts:1090-1098` and multiplies `nectarFlow` through `forageWeather` in `updateColony` (`bees.ts:1100-1124, 325-353`). The same `forageIndex` is recomputed at contract settlement (`bees.ts:1510-1519`) so drought also docks pollination fees. `droughtDesiccationFactor` (`:102-105`) is `max(0.3, 1 - 0.7*severity)`.

**Runtime probe (pure functions).** `droughtDesiccationFactor(0.8)=0.44`, `(0.6)=0.58`; `forageIndex` clean=1.0, drought-0.8=0.44. Drought is live in both honey and fee paths.

**Finding (Medium).** The 0.3 floor means modeled drought removes at most ~56–66% of forage; honey falls to ~44–58% of clean, not "near zero" as the lens expects. With seed 1's catalog regime being `neutral` (stage 2), the drought severity there comes only from a rolled event or dry streak, not the regime. **Fix:** lower the floor (or raise severity) and assert the intended minimum in a calibrated test; align fallback regime mapping first.

**Verdict:** functional and consequential, but desiccation depth is calibrated shallow.
