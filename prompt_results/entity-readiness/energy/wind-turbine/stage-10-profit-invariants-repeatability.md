# Stage 10 — Profit, invariants and repeatability — Wind turbine

Gate classification: **Technical PASS in source (with WI-02) / economics Not established**.

## Claim under audit

Reconcile a fixed-seed year through capital, 10% decommission, 8760×PR×windMultiplier generation, floor, export and 8¢/kWh; repeat a second year; verify invariants.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `convert_field_to_energy` → `settle_energy_contracts` → `sell_power_export`; `get_enterprise_status` |
| Registration + availability predicate | exposed once, state-derived |
| Handler | conversion :559-708; settlement :754-896; wind branch :797-800; export `power-system.ts:464` |
| Engine mutation | capital −1,400,000¢/acre; liability −10%; cash from `max(floor, metered)`; export ×0.5×8¢ |
| Scheduler / Night caller | `runTick` (`tick.ts:80`); `postLedgerEntry` (`ledger.ts:141`) |
| Persisted state + invariants | settled weather/multiplier/kWh persist; `assertStateInvariants` (`invariants.ts:115`), `invariants-extra.ts:238-276` |
| Observation / alert | status/observation read persisted truth (applied multiplier hidden — WI-02) |
| Ledger / NAV settlement | balanced postings; `computeNav` (`scoring.ts:757`), `scoreFarmRun` (:968) |
| Exact source symbols | `diversified-enterprises.ts:88,99,105,280,797-800,817`; `power-system.ts:441-461` |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | capital + 10% decommission | :88,604-606 | source-verified | PASS |
| 2 | wind generation arithmetic | :797-800,808,816 | source-verified | PASS |
| 3 | second-year persistence | `lastSettledYearIndex` :859; due filter :762-764 | source-verified | PASS (code path) |
| 4 | invariants survive | `tick.ts:80`; `invariants.ts:115`; `invariants-extra.ts:238-276` | source-verified | PASS |
| 5 | fixed-seed 365-day run | none executed | runtime-probed | NOT PROBED |

## Gate assessment

Technical support PASS with WI-02 observability gap; Repeatable/economical not runtime-probed; economics not claimed.

## Findings pinned to this stage

WI-02 (open, Medium, observability). Economics explicitly not claimed.

## Stage verdict

Source supports a repeatable invariant-safe wind year; multiplier observability is partial and no fixed-seed run was executed. Evidence class: **source-verified** (arithmetic), **runtime-probed: none**.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. WI-02 remains Medium; applied multiplier absent from status. Post-remediation context: WI-01 — `retire_energy` releases the payable once, clears `energyUse` and removes site records. Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/calibrated-weather.ts#WET_REGIME_PROBABILITY_MULTIPLIER`, `src/farmbench/engine/weather.ts#dailyWeather`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
