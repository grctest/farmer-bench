# 12 — Profit, invariants and repeatability

## Verdict

- **Technical support: fully supported** (the loop executes every Night; a second crop year preserves the asset, condition, service state and rule binding; invariants are checked every Night close).
- **Economic viability: negative in a 365-day season.** The collector's cash upkeep exceeds the labour value it frees, and the 3,200,000¢ capital cannot pay back inside the horizon.

## Reconciliation (fixed scenario: 200 layer head, 365 days, seed `farmbench`, standard)

| Line | Source of truth | Value/yr |
|---|---|---|
| Layer daily production | `catalog/data/animals/animals.json` `layer.daily_product_units_per_head = 0.85` | 200 × 0.85 = 170 eggs/day |
| Collector cap | `AUTO_EGG_DOZENS_PER_HEAD = 0.08` → 0.96 eggs/head/day cap; capped by accrued `productUnits` | collects the 170 accrued eggs/day (≈62,050/yr) |
| Egg value | catalog `eggs` 320¢/dozen; `EGG_CENTS_PER_DOZEN`; `round(collected/12 × 320)` | ≈1,653,500¢ |
| Capital | profile `capitalCents` | 3,200,000¢ (one-time; residual NAV at 100% = 3,200,000¢) |
| Annual maintenance | `chargeAutomationAnnualMaintenance` | −200,000¢ |
| Condition service | 1 pt/Night × 365 = 365 pts × 2,000¢/pt (`automationRepairCostCents`) | ≈−720,000 to −730,000¢ |
| Labour upkeep | `chargeAutomationLabourNight`: 0.5 h/day × 1,800¢/h (`DIRECT_LABOUR_CENTS_PER_HOUR`) | −328,500¢ |
| **Cash upkeep before capital** | | **≈−1,250,000¢/yr** |
| Owner hours freed | 1.25 h/day → `overheadReserveHoursForState` (schedulable reserve, not cash) | 1.25 × 365 = 456 h (worth ≈821,250¢ only if valued at 1,800¢/h) |

### Incremental economics (correct basis)

Eggs are produced and manually collectable without the asset (`manage_livestock action=collect`, owner hours only). The collector therefore adds no new egg revenue; its incremental benefit is 1.25 h/day of owner time (never booked as cash) against ≈1,250,000¢/yr of cash upkeep. Even valuing the freed hours at the direct rate (≈821,250¢/yr), the asset is **net negative ≈−437,000¢/yr**, and the 3,200,000¢ capital never pays back in the year.

### Naive gross-revenue view (for completeness)

Crediting the collector with the full egg value gives ≈1,653,500 − 1,250,000 = ≈403,500¢/yr; payback on 3,200,000¢ is ≈8 years, far beyond 365 days.

## Repeatability check (second crop year in the same continuous run)

| Check | Source | Result | Evidence |
|---|---|---|---|
| Year rollover | `clock.ts#advancePhase` (day 365 → `yearIndex + 1`, day 1) | asset, condition, rule binding persist in state | source-verified |
| Second-year maintenance | `chargeAutomationAnnualMaintenance` (`lastMaintenanceYearIndex !== clock.yearIndex`) | re-charges once in the new year | source-verified |
| Service state after year roll | condition keeps decaying; `automationServiceObservation.serviceDue` recomputed from persisted `conditionPct` | service due persists | source-verified |
| Rule binding after roll | `state.automation.rules` unchanged; `assetForRule` reads the same list | binding persists | source-verified |
| Invariants | `runTick` → `assertStateInvariants`; `assertLeverageState`; `assertAutomation` | state valid across the boundary | source-verified |
| Second season as a new run | `buildStartingState` builds a fresh opening state | a new run does not inherit automation assets (by design) | source-verified |

## Ordering and invariants

- `runNightAutomations` runs in `createSchedulerSystem` before dispatch; it first runs infrastructure/drainage/waste night passes, then `chargeAutomationAnnualMaintenance`, then `chargeAutomationLabourNight`, then rule execution, then `advancePowerNight`, then stores `lastAutomationNight`.
- `autoEggCollection` is idempotent per day by lot id; the ledger entry is one inventory/livestock_sales pair; the herd's `productUnits` is decremented by exactly the collected units.
- Every Night closes with `assertStateInvariants` (full hub) / `assertSummaryInvariants` (cheap tier).

## Evidence class

source-verified (arithmetic derived from catalog constants and published rates; no runtime probe).

## Post-remediation note (2026-12-30)

Wear is now `100 / 365` condition points per working Night, so 365 working
Nights cost one 200,000¢ annual-fee repair rather than ~730,000¢. Annual cash
upkeep is ≈728,500¢ (200,000¢ maintenance + 200,000¢ wear + 328,500¢
still-required hands). Even crediting the full ≈1,653,500¢/yr egg value, the
3,200,000¢ capital pays back in ≈3.5 years, so the asset remains not viable in
a single 365-day season; this is modeled pricing, not an engine defect.
Verified wear-cycle arithmetic in
`tests/unit/engine/egg-collector-readiness.test.ts` ("EC-F1").

