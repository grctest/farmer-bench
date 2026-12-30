# Generator auto-transfer (`generator_auto_transfer`) — FarmBench individual-entity audit

Static, source-first audit of the `generator_auto_transfer` automation asset for
`prompts/plan-prompt/automation-08-generator-auto-transfer.md`.
Re-derived from the current tree on 2026-12-28. `src/`, tests, catalogs,
configuration and `lat.md/` were not modified.

## Verdict

**Partially functional.**

- **Technical support (source-verified):** the purchase → `installGenerator`
  (20 kW, 200 L) → power/load gate → Night rule path → condition/service →
  observation/alert → NAV/settlement loop is present and wired end to end.
  One Medium state-inconsistency defect is verified open: a bound `security`
  rule makes a carried outage night wear the transfer switch twice (F-01).
  Several Low helper/message drift findings are also open.
- **Economic result (source-derived, not runtime-probed):** the asset has zero
  direct revenue and its own `security` rule is honestly notice-only. Its
  recurring 160,000¢/yr maintenance plus 0.1 h/day (180¢/day, 65,700¢/yr) paid
  labour exceeds the expected avoided loss from outages in a 365-day run unless
  the farm also operates powered assets with a large enough avoided cost. A
  standing rule with no executed effect is not profitability.
- **Runtime:** no fixed-seed dispatcher probe was run (not authorized in this
  pass). No runtime-success claim is made; all positive claims below are
  **source-verified** only.

## Persona and fixed parameters

| Parameter | Value |
|---|---|
| Seed | `farmbench` (the `runNightAutomations` default seed) |
| Ruleset | `realism_v1` (the single realism mode) |
| Opening scenario | `buildStartingState(catalog)` (default opening, 10,000,000¢ cash) |
| Horizon | 365 days, 4 phases/day (1,460 ticks), year 0 |
| Persona | AI agent buys the transfer switch, binds it to `security`, keeps fuel above the two-night reserve, survives a seeded grid outage, services the unit |

## Evidence summary

| Check | Result |
|---|---|
| `generator_auto_transfer` profile and numbers | source-verified |
| Purchase/scale/cap/cash gates and single ledger post | source-verified |
| `installGenerator(20, 200)` call at purchase | source-verified |
| Night rule → asset binding → `applyAutomationEffect` | source-verified |
| Notice-only effect with a live indirect power seam | source-verified |
| 0.05 L/kW-night burn (1 L/night at 20 kW) and two-night alert | source-verified (alert reachability Low, F-03) |
| Condition decay, service cost, threshold and stop-at-zero | source-verified; double-wear defect F-01 open |
| NAV bucket, forced-liquidation haircut, cash/ledger | source-verified |
| Observation/alert wiring and live callers | source-verified |
| Runtime dispatcher success | **not probed** |

## Findings overview

| Id | Severity | Summary |
|---|---|---|
| F-01 | Medium | Bound `security` rule causes double condition wear on a carried outage night |
| F-02 | Medium | `POWER_UNAVAILABLE` always names `refuel_generator`, even when the blocker is a worn switch, no generator, or load > capacity |
| F-03 | Low | Two-night reserve alert needs <2 L, i.e. ~199 outage nights from the 200 L install reserve |
| F-04 | Low | `buyAutomationAsset` persists caller `linkedId` on farm-wide kinds including `generator_auto_transfer` |
| F-05 | Low | `sellAutomationAsset` credits only proceeds, stranding book value in the `equipment` account |
| F-06 | Low | `get_power_status` top-level `enablingTool` is unconditionally `settle_power_export` |

Full detail, exact fixes and regression scenarios are in
[findings-and-fixes.md](findings-and-fixes.md).

## Report contents

- [verification.md](verification.md) — symbol, file, schema and call-site inventory
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios
- [01-identity-profile.md](01-identity-profile.md)
- [02-purchase-scale-gate.md](02-purchase-scale-gate.md)
- [03-rule-setup-enabling.md](03-rule-setup-enabling.md)
- [04-night-execution.md](04-night-execution.md)
- [05-persisted-effect.md](05-persisted-effect.md)
- [06-condition-service.md](06-condition-service.md)
- [07-power-load.md](07-power-load.md)
- [08-enterprise-interaction.md](08-enterprise-interaction.md)
- [09-observation-alerts.md](09-observation-alerts.md)
- [10-nav-resale.md](10-nav-resale.md)
- [11-failure-recovery.md](11-failure-recovery.md)
- [12-profit-repeatability.md](12-profit-repeatability.md)

## Method

- Design docs read first: root `README.md`, `CHANGELOG.md`, and the non-test
  `lat.md/` files (notably `scheduler`, `land-water`, `weather`,
  `community-welfare`, `enterprise-economics`, `scoring`, `finance-night`,
  `environmental-systems`, `tool-catalog`, `tool-domains`, `tool-plumbing`,
  `tools`, `machinery-labor`).
- Current source is the authority; prior audit content in this folder was
  replaced, not cited.
- Evidence classes: `source-verified` for every claim; `committed-artifact` only
  when naming an existing test file. No `runtime-probed` claim was made.
- `bun test` and the full check chain were not run.
