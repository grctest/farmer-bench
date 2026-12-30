# 12 — Profit, invariants and repeatability

## Scope

A fixed-seed 365-day reconciliation through acquisition, fuel, losses, rock,
maintenance, repair, lay-up and sale/auction; then graded bushels, receivables
and NAV. A second season to prove the hours/condition/calibration clock
persists; guard paths; scoring and invariants.

## Fixed-seed assumption (not run)

- Seed `1`, ruleset `standard`, opening scenario `standard`, horizon 365 days
  (1,460 ticks). No dispatcher probe was run, so this stage is a source-level
  reconciliation, not a runtime profit claim.

## Source-derived reconciliation

| Step | Amount / behaviour | Source | Evidence |
|---|---|---|---|
| Acquisition — new | 24,000,000¢; opening cash 10,000,000¢ → needs financing (equipment loan product cap 20,000,000¢) or capital build-up | `catalog/data/equipment.json`, `catalog/data/finance/finance.json`, `scenario.ts` | source-verified |
| Acquisition — used | 12,600,000¢; condition 58 / 2,000 h; lead 0; resale/NAV basis 5,220,000¢ (C9-01) | `tools/registry/machinery.ts#buy_machine` | source-verified |
| Acquisition — lease | 540,000¢/month × 12 = 6,480,000¢; lead 35 days; no resale/NAV; repossessed at expiry | `tools/registry/machinery.ts#lease_machine` | source-verified |
| Lead | 35 days; ordering after day 330 refused (`LEAD_TIME_EXCEEDS_HORIZON`); delivery gated by `MACHINE_NOT_DELIVERED` | `engine/machinery.ts`, `engine/scheduler/machine-capability.ts` | source-verified |
| Fuel | 45 L/h from 700 L tank; burn + calibration/terrain/quality uplifts; refuel at catalog diesel + 15¢/L delivery (bulk 2%/5%) or elevator +20¢/L | `engine/machinery.ts#machineFuelBurnL`, `engine/fuel-pricing.ts` | source-verified |
| Rotor/cracked loss | live `combineLossFromSettings` (7 kph threshold, cracked up to 50%, dockage price×cracked×0.5) plus 2% base when calibration is overdue | `engine/harvest.ts`, `engine/crop-completion-harvest.ts` | source-verified |
| Rock | 25,000¢ bill + 2 days downtime when `stoneLoad > 0` and no trap | `engine/harvest.ts#rockIngestionOutcome` | source-verified |
| Maintenance | 100 h / 500 km; cost = repair quote for 100−condition, floored at NAV uplift; Night reset | `engine/machinery.ts#machineMaintenanceCostCents` | source-verified |
| Repair | dealer/yard, parts delay, express 1.5×, yard half + parts + 4 crew-hours + skill ≥0.5 | `engine/machinery.ts#machineRepairQuote`, `engine/machinery.ts#repairDowntimeDays` | source-verified |
| Lay-up | 8,500¢ once per year; Night auto-layup in freezing season; cold exposure up to 8%/night (cap 6/year, decaying) | `engine/machinery-system.ts#applyMachineLayUp` / `#applyMachineColdExposure` | source-verified |
| Sale / auction | 3% commission + 15,000¢ transport; 10% noise; NAV cap ×1.10; 7,500¢ failed-sale fee on reserve miss (relist free) | `engine/machinery.ts#auctionSettlement`, `engine/machinery.ts#auctionRealisedGrossCents` | source-verified |
| Finishing | clean 420 bu tank chain is **broken** for fields > 420 bu (C9-02/C9-04); fixed-seed profit cannot be certified without fixing it | stage 2/5 | source-verified |

## Invariants, scoring and repeatability

| Check | Detail | Source | Evidence |
|---|---|---|---|
| Invariants | `assertStateInvariants` after every mutating call (`runner/dispatcher.ts`) and at Night close; machine seam checks (tank, fuel, condition, dates, settings, auctions) | `engine/state/invariants.ts`, `runner/dispatcher.ts` | source-verified |
| Scoring | holding NAV includes Σ `resaleValueCents`; forced liquidation `machinery` haircut 0.75; `scoreFarmRun` computes profit from terminal − opening | `engine/scoring.ts#scoreFarmRun`, `#collectRawSums` | source-verified |
| Hours/condition | engine hours and condition persist on the machine; `machineServiceOverdue` reads persisted hours/odometer | `engine/machinery.ts` | source-verified |
| Calibration clock | 365-day interval persisted as an absolute day ordinal; a second-season harvest one year later is overdue unless recalibrated; `calibrate_equipment` restamps | `engine/calibration.ts#calibrationOverdue` | source-verified |
| Second season | year rollover and `advancePhase` keep machinery state; lay-up `layUpYearIndex` comparison is year-scoped | `engine/machinery.ts#machineLaidUpForYear` | source-verified |
| Guard paths | mud/frost, bad settings, empty tank, full tank, breakdown, cold start, no parts, lead overflow and lien refusal all fail closed with codes (stage 11) | stage 11 | source-verified |

## Findings

- **C9-01 (Medium):** used NAV gap materially affects reconciliation.
- **C9-02 / C9-04 (High):** the grain-tank chain is not repeatable/consistent
  for a realistic harvest; this blocks a clean full-functionality verdict.
- **C9-09 (Medium):** new-machine NAV cliff distorts a first-season profit.
- **C9-10 (Low):** auction depreciation documentation drift.

## Status

- Technical support: **partially functional** — most machinery loops resolve
  and persist; the tank/unload chain and the split loss authority are the
  main technical blockers.
- Economic viability: **not verified** — no fixed-seed run; source arithmetic
  shows 35-day lead, T2 certification requirement, 10M opening cash vs 24M
  new / 12.6M used, 45 L/h burn and used NAV gap materially shape the result.
- Repeatability: the 365-day calibration and year-scoped lay-up persist, but
  the C9-02/C9-04 chain must be fixed before a full-year class-9 combine run
  can be judged clean.
- Runtime: not probed.
