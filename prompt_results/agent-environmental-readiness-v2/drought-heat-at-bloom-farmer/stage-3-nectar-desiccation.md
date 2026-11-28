# Stage 3 — Nectar desiccation (drought-heat at bloom)

**Intent.** A dry regime should cut honey gain toward zero by desiccating nectar/forage (`lat.md/livestock.md#Apiary`, `lat.md/weather.md#Climate regimes`).

**Source-verified chain [S].** `bees.ts#createApiarySystem:908-918` derives `droughtSeverity` (event 0.8 / drought regime 0.6 / ≥14-day dry streak ≤0.7) and passes it to `apiary-quality.ts#forageIndex:358` at both tick (`bees.ts:1090-1098`) and settlement (`bees.ts:1510-1518`). `forageIndex` multiplies by `droughtDesiccationFactor` (`:395`).

**Runtime probe [R].** Clean forage 1.0 → severity 0.8 gives 0.44, 0.6 gives 0.58, 1.0 gives 0.30 (`apiary-quality.ts:102-105` floor 0.3). Forage scale at settlement is floored at 0.4 (`bees.ts:1518`).

**Findings.**
- **Medium (F34-04) [S]/[R]** — desiccation floors at ~0.44 of clean nectar for the strongest event severity, not near zero. **Fix:** lower the floor / raise effective severity and assert the intended minimum in a test.
- **Medium (F34-05) [S]** — advisory `manage_bees action:forage` (`registry-livestock-bees-actions.ts:1513`) calls `forageIndex` without `droughtSeverity`, so the agent's pre-harvest reading disagrees with settlement. **Fix:** share one `forageIndexForState` helper across advisory, tick and settlement.

**Resolved (verified):** drought reaches apiary honey gain and pollination settlement, not just crop yield — confirmed live at `bees.ts:1090`/`:1510`.
