# Ventilation controller — individual-entity audit

Audit of the `ventilation_controller` automation asset (1,800,000¢ capital, 120,000¢/yr maintenance, 4 kW, 0.75 h/day saved, 40-head minimum, `frost_heater` rule). Re-derived source-first on 2026-12-28 from the current `src/` and `lat.md/` tree; prior audit folders were not used to establish status.

## Audit parameters (fixed for any probe)

- **Seed:** `farmbench` (the `runNightAutomations` and `weatherForStateRead` default).
- **Ruleset:** `realism_v1` (single mode; `runConfig.rulesetId`).
- **Opening scenario:** canonical `buildStartingState` — 60-head `layer` herd `H-001`, 10,000,000¢ starting cash, default fields; `ventilation_controller` `scaleBasis: 'head'` with no `targetSpeciesIds`, so 60 ≥ 40 qualifies.
- **Horizon:** 365 days (4 phases/day, 1,460 ticks) ending at the Night year boundary.
- **Runtime probe:** not run in this pass (a minimal fixed-seed dispatcher probe requires explicit operator authorization). All runtime claims are marked not re-probed.

## Overall verdict

**Partially functional.**

- **Technical support:** Source-verified end to end across all twelve stages. The purchase gate, id-based service/sale, condition wear, `frost_heater` binding, powered Night execution, real `+0.5` herd `healthPct` mutation, power gating, observation/alerts and NAV are all present with live callers. One Low-severity disclosure gap remains: `get_automation_status` does not expose the asset's last Night execution (observation and `get_power_status` do).
- **Economic viability:** not re-probed. Source arithmetic shows a real capacity benefit (0.75 h/day saved, 0.25 h/day still charged) but the standalone fixed-seed 365-day reconciliation was not executed.

## Evidence classes used

- `source-verified` — traced in the current source tree.
- `committed-artifact` — none relied on for current status.
- `runtime-probed` — none in this pass.
- `historical` — prior reports referenced only for finding IDs, never for current status.

## Report contents

- [verification.md](verification.md) — anchor/file/`lat.md` resolution and evidence classification.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fix and regression scenarios.
- [01-identity-profile.md](01-identity-profile.md) — identity, profile constants, scale basis.
- [02-purchase-scale-gate.md](02-purchase-scale-gate.md) — purchase, gates, ID minting, ledger posting.
- [03-rule-setup-enabling.md](03-rule-setup-enabling.md) — `set_automation` binding to `frost_heater`.
- [04-night-execution.md](04-night-execution.md) — `runNightAutomations` and the advisory trap.
- [05-persisted-effect.md](05-persisted-effect.md) — `applyAutomationEffect` ventilation branch.
- [06-condition-service.md](06-condition-service.md) — wear, service cost, due-service alert.
- [07-power-load.md](07-power-load.md) — 4 kW gating and outage behaviour.
- [08-enterprise-interaction.md](08-enterprise-interaction.md) — frost/herd downstream consumption and no-mutation control.
- [09-observation-alerts.md](09-observation-alerts.md) — status, power status, observation, alerts; refutes the test-only-caller claim.
- [10-nav-resale.md](10-nav-resale.md) — NAV accounting, resale, double-count check.
- [11-failure-recovery.md](11-failure-recovery.md) — failure modes and recovery paths.
- [12-profit-repeatability.md](12-profit-repeatability.md) — economic reconciliation and repeatability.

## Resolved items not re-reported as open

Per the current source, the previously noted issues are resolved and are not open findings: `generatedKwh` schema fallback; worn-out alert enabling tool (`service_automation`); automation resale (`sellAutomationAsset` / `sell_automation`); and the `lat.md/scheduler.md#Capital automation` rule-authority statement.

## Method

- Every `src/...ts#symbol` and `lat.md/...` reference was resolved against the current tree.
- Every named helper's callers were searched across `src/` to confirm live loops vs test-only helpers.
- No source, tests, catalogs, configuration or `lat.md/` files were modified.
