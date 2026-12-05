# 2 — Lactation (prompt 71)

**Verdict: Partially functional** (source-verified; runtime not re-probed).

Daily milk: tick path `advanceHerdForTick` computes units via
`productUnitsPerHead` (incl. parlor condition, dump share, missed-milking
factor −15%/session, `engine/dairy-operations.ts#missedMilkingFactor` l.167)
from the Wood curve `woodLactationYieldLbPerDay`
(`calibrated-livestock.ts:224`, peak 85–100 lb at 50–60d, zero past 305d);
`dailyMilkKg` (l.152) adds 1.15× for 3 milkings. The tick persists herd
`milkFatPct/milkProteinPct` from `deriveMilkComponents` (l.1679-1750).

Dry-off, three thresholds (documented divergence, MC-08):
- Automatic: `dairyDryOffDue` at DIM ≥ 245 (305−60,
  `calibrated-livestock.ts:312`) — tick `dryCow`/`newlyDry` notice
  (`livestock-tick.ts:1060`); `advanceHerdGestation` holds a dry open cow's
  clock at 245 (`livestock-breeding.ts:262`).
- Manual: `manage_livestock action=dry_off`
  (`registry-livestock-husbandry.ts:145`) requires `dryOffEconomics.eligible`
  (DIM ≥ 200, l.1272), sets `lactationDay=305, productUnits=0, mastitis−1,
  scc=min(scc,300)`; its economics use a **hardcoded peakYieldKg 27** (l.151),
  not the herd's calibrated/genetics peak.
- Curve end: `shouldDryOff(days,0)` ⇔ DIM ≥ 305 (l.949).

Prerequisite: collect requires delivered `milking_parlor` or serviced robotic
milker (`registry-livestock.ts:1240-1256`, `PREREQUISITE` + `buy_machine`),
plus a qualified milker or owner path (l.1305-1390) — see stage 6.
