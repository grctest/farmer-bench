# 5 — Cold chain (prompt 71)

**Verdict: Partially functional** (source-verified; runtime not re-probed).

Physics: every tick `dairyTankTick` (`dairy-operations.ts:474`) →
`nextTankTempC` (l.205): passive leak toward ambient (0.12·gap, cap 4°C/tick)
minus cooler capacity (bound tank condition + thermostat-lapse ×0.6,
`bulkTankCoolerCapacityCPerTick` l.411); cooler failure (event) adds +3°C/tick
with removal disabled. Persisted `herd.tankTempC` is written by the tick
(l.1748); Night full dump (share ≥ 1 at ≥9°C) zeroes `productUnits` and
raises `tankDumpNotice` (`WARM_TANK`/`COOLER_FAILURE`, l.506).

Recovery (all paid, persisted-truth, caller temperature ignored):
`manage_dairy action=cool_tank` 900¢ → `tankTempC = 3` (`animal-care.ts:1875`);
`action=service_cooler` 4500¢ → capacity sized to ambient heat (l.1906);
`action=bind_tank` binds a delivered serviceable `bulk_tank` (2000L gate,
l.1830). Statuses agree: dairy status and sale both read
`bulkTankObservation` (MC-01 resolved — unclamped head-weighted mean,
`headWeightedTankTempC` l.352; a warm herd cannot be averaged under the 4°C
line by clamping, and caller `tankTempC` is echoed in `ignoredArgs`).

Residual defect (MC-05): the graded share (4°C→0 … 9°C→1,
`tankDumpShare` l.448) is applied to tick accrual, but at collect and sale
`milkAndBlock` blocks **binary** at >4°C (`tankCoolingOk` l.175). On the sale
path the post-gate dump-share scaling (`registry-livestock-sales.ts:1131-1140`)
can therefore only ever multiply by (1−0): the graded middle band (4–9°C) is
unreachable as a partial sale, and milk the tick already partially dumped is
then blocked outright.
