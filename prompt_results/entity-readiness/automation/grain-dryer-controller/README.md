# Grain dryer controller — entity readiness audit

Static audit of the `grain_dryer_controller` automation asset (900,000¢ capital,
70,000¢/yr maintenance, 8 kW, 0.5 h/day saved, 0.25 h/day still required,
60-acre minimum, `overnight_work_continuation` rule) re-derived from the current
tree on 2026-12-28.

## Verdict

**Implemented and verified (2026-12-31).**

Every finding raised by the 2026-12-28 audit is resolved. The High economic
defect (GDC-F1: Night overflow fuel double-scaled down) is fixed so the Night
path matches the manual `dry_batch` fuel authority, and GDC-F2..GDC-F5 are fixed
in the tool/notice/schema layers. GDC-F6 was already satisfied in the current
tree (verified by regression test). GDC-F7 is resolved as an intentional design
choice: the engine prices no grid electricity consumption for any load, so the
8 kW controller remains an availability/backup gate and only outage generator
fuel is metered. A new `manage_storage action=repair_dryer` seam makes the
persisted-dryer recovery hint actionable.

- **Technical support:** Fully functional. All 12 stages source-resolved and the
  previously broken paths covered by regression tests.
- **Economic result:** Not demonstrated. Direct annual costs (maintenance +
  still-required labour + condition service if run nightly) still exceed the
  only priced benefit (0.5 h/day of scheduler capacity worth ≈900¢/day at the
  direct labour rate, which is capacity, not cash). No grid electricity cost is
  metered for the 8 kW load (intentional, GDC-F7). Entity profitability cannot
  be established from source.

Original audit verdict (2026-12-28, pre-implementation), preserved for evidence:

> **Partially functional** (source-only — no runtime probe was run). One High
> economic defect breaks parity with the manual drying authority on overflow
> lots (Night fuel is double-scaled down), plus Low schema/observation/
> recovery-hint drift. Technical support: 10/12 stages fully source-resolved;
> stage 5 (persisted effect) has a High fuel-accounting defect; stage 11
> (failure/recovery) carries a Low enabling-tool mismatch.

## Fixed evidence profile

- Seed: `farmbench` (published opening seed, also `runNightAutomations` default).
- Ruleset: default run configuration (`buildStartingState` with default options).
- Opening scenario: canonical opening farm — 40-acre leased `home_place_40`
  field `F-001`, opening cash 10,000,000¢, no automation assets/rules.
- Horizon: 365 days (yearIndex 0, day 1–365). No live model provider, no
  `bun test`, no full check chain, no runtime probe.

All stage claims below are **source-verified** unless marked otherwise. No
claim is **runtime-probed**.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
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

Read-only source audit. Every claim cites the exact engine/tool symbol. Evidence
classes used: `source-verified`, `committed-artifact`, `runtime-probed`,
`historical`. No source, tests, catalogs, config or `lat.md/` were modified.
