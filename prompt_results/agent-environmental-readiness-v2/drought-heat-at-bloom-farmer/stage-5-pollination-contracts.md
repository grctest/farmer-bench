# Stage 5 — Pollination contracts (drought-heat at bloom)

**Intent.** Heat-scaled and drought-scaled pollination should reduce settlement on active contracts (`lat.md/livestock.md#Apiary#Pollination booking-fee fallback`).

**Source-verified chain.** At `endDay` night, `bees.ts#createApiarySystem:1453-1582` settles each accepted contract. `fulfilledColonies` requires a colony seam to a flowering, pollination-sensitive stand with `bloomOverlapDays > 0` and a live colony (`:1462-1486`). `forageIndex` (`:1510-1518`, including `droughtSeverity` and `smokeIndex`) becomes `forageScale = max(0.4, min(1, forage))` (`:1519`); `feeFactor = (1 - fallout.feeDockShare) * forageScale * coverage` (`:1524`); `settlementCents = feeCentsPerHive * fulfilledColonies * feeFactor` (`:1526-1535`), posted to `contractor_expense/cash` (`:1591-1609`). Drought-0.8 forage 0.44 therefore cuts a delivered fee by ~56%; the 0.4 floor prevents total collapse.

**Finding (Medium).** The advisory `manage_bees action:forage` path (`tools/livestock/registry-livestock-bees-actions.ts#manageBeesForage` / `forageIndex` call) can be computed without `droughtSeverity`, while settlement supplies it (`bees.ts:1517`). An agent forecasting contract cash from the advisory will overestimate it during drought. **Fix:** extract one `forageIndexForState(state, day, field)` helper used by the advisory, the daily tick and settlement.

**Verdict:** settlement is real, heat/drought-aware, and posts cash; no dead end. The main risk is advisory/settlement divergence.
