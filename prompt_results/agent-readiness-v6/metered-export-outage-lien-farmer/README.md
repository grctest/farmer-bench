# 104 — Metered-export outage lien farmer

Audit method: source-first read/grep only (no bash, tests, or providers). Runtime **not re-probed**.

- Persona (recorded, not executed): seed `7`, single baseline ruleset, standard opening + converted energy site + pledged collateral, 365-day horizon with a multi-day outage.
- Evidence: **source-verified** = traced in current `src/`; **committed-artifact** = README/CHANGELOG; **runtime-probed** = none.

## Verdict

| Axis | Verdict |
|---|---|
| Technical | **Mostly functional.** Meter truth, outage→Night carry, generator burn, lien gate on both export names, payoff→release, and one-time meter settlement are all live. Two residuals: export not paused when a generator carries load (F104-01, Medium), contract+export double-pay (F104-02, High), and a narrower `generatorUsable` poison case (F104-03, Low). Prompt-note Lows M104-01/M104-03 are **resolved** in current source. |
| Economic | **Not established.** Tariff is 8¢/kWh buy and export (`power-system.ts:52-55`); no 365-day run was executed. Double-pay (F104-02) would overstate viability if exploited. |

## Index

- [01 Meter truth](01-meter-truth.md) — Pass (settlement), see F104-02 for contract interaction
- [02 Outage](02-outage.md) — Partial (F104-01)
- [03 Critical load](03-critical-load.md) — Pass with Low residual (F104-03)
- [04 Lien gate](04-lien-gate.md) — Pass
- [05 Release and basis](05-release-and-basis.md) — Pass, except F104-02 double-pay
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Top findings

1. **F104-02 (High)** — `settleEnergyContracts` pays 100% of generation at buy price **and** credits 50% to the meter, which `settlePowerExport` pays again (up to 150%).
2. **F104-01 (Medium)** — `settlePowerExport` gates on `powerAvailable`, not `gridUp`: with a load-carrying generator, export settles during a grid outage instead of pausing.
3. **F104-03 (Low, residual of M104-02)** — a worn-out `generator_auto_transfer` automation asset poisons an otherwise-live infrastructure generator in `generatorUsable`.
