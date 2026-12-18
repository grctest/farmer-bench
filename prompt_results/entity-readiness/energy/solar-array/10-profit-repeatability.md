# Stage 10 — Profit, invariants and repeatability (`solar`)

**Verdict: Not verifiable at runtime** (source-wired; source-derived economics are one-season NAV-negative). No fixed-seed 365-day run, no second-year replay and no storm-seeded run was performed per operator instruction.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate |
|---|---|---|---|
| Capital 900,000¢ + 10% decommission | `diversified-enterprises.ts#ENERGY_ECONOMICS.solar`, `#DIVERSIFIED_DECOMMISSION_SHARE`, `#convertFieldToEnergy` | source-verified | Settled |
| Generation by `solarMj`, 40% floor, 50% export, 8¢ | `#settleEnergyContracts`, `#ENERGY_CONTRACTED_FLOOR_SHARE`, `#ENERGY_GRID_EXPORT_SHARE`, `power-system.ts#catalogPowerPrices` | source-verified | Settled |
| Once-per-year and once-per-credit posting | `#energySettlementOnceKey`, `#powerExportSettlementOnceKey`, `ledger.ts#postLedgerEntry` | source-verified | Durable |
| Condition/meter/settlement history persists | `lastSettledYearIndex`, `lastSettledSolarMjTotal`, `lastSettledKwhGenerated`, `lastSettledConditionFactor`, `exportCreditSequence` on persisted state | source-verified | Durable |
| `assertStateInvariants` holds | `tick.ts#runTick` line 117; `invariants.ts#assertStateInvariants` → `assertDiversifiedState` cap/meter checks | source-verified | Durable |
| Repeatable second cycle | second-year settlement is gated by `lastSettledYearIndex !== clock.yearIndex` and a distinct once key | source-verified (static) | Not runtime-probed |
| One-season NAV delta | `diversified-enterprises.ts#energyNavDeltaCentsPerAcre` = −330,000¢/acre | source-derived | Economic |

## Complete trace

- **Public tool/action and schema.** Full loop: `convert_field_to_energy` → `get_enterprise_status` (watch `solarMjToday`/condition) → `settle_energy_contracts` (day 365) → `sell_power_export` → `get_power_status`/`get_nav_breakdown` → optional `retire_enterprise`. All registered, provider-visible, with complete schemas (stages 1–9).
- **Registration / availability predicate.** No hidden prerequisites; the only hard gate is engine-side day 365 for settlement and grid/lien for export.
- **Handler / engine mutation.** Conversion pays capital and books decommission; settlement pays the contracted share and credits the export meter; export settlement pays the metered credit; retirement discharges decommission and removes the site/structure/seam. Each mutation is balanced and once-keyed.
- **Scheduler/Night caller.** `runTick` advances the clock, runs systems and calls `assertStateInvariants` each tick; `applyStructureWeatherDamage` can derate the structure; `advancePowerNight`/outage logic can block export settlement. There is no Night caller for energy settlement itself, so the loop depends on the agent calling its tools.
- **Persisted state and invariants.** Site meter stamps, ledger once keys, `exportMeterKwh`/`exportCreditSequence` and `accounts_payable` survive ticks and phase boundaries by construction. A second year would produce a new `energy-settlement:<asset-key>:<year>` key and a new `power-export-settlement:<year>:<creditSequence>` key, so history is not overwritten; this is static evidence only — no multi-year run was executed.
- **Observation/alert.** `get_enterprise_status`/`get_power_status` disclose the state and enabling tools; `buildObservation` projects the same truth. No proactive settlement/export alerts exist (stages 5–6).
- **Ledger/NAV settlement.** Cash, `other_income`, `losses`, `equipment`, `accounts_payable` post exactly once per event; NAV includes structure resale, removes cropped-field production via `energyUse`, and reads decommission once through pooled payables.
- **Exact source symbols.** `src/farmbench/engine/diversified-enterprises.ts#ENERGY_ECONOMICS`, `#ENERGY_METER_PROFILES`, `#ENERGY_CONTRACTED_FLOOR_SHARE`, `#ENERGY_GRID_EXPORT_SHARE`, `#energyNavDeltaCentsPerAcre`, `#energySettlementOnceKey`, `#settleEnergyContracts`; `src/farmbench/engine/power-system.ts#powerExportSettlementOnceKey`, `#POWER_BUY_CENTS_PER_KWH`, `#POWER_EXPORT_CENTS_PER_KWH`; `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/state/invariants-extra.ts#assertDiversifiedState`; `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#hasLedgerOnceKey`; `src/farmbench/engine/scoring.ts#computeNav`.

## Technical support (source-wired)

The 10-stage loop is source-connected: one catalog-backed `solar` site type, a metered structure seam, deterministic weather→kWh→cash/export settlement, once keys, NAV/decommission treatment, status reads and specific rejections. No source-level core-loop blocker was found. The gaps are agent-friction/economic-calibration findings, not dead dispatch paths.

## Economics (source-derived, not runtime-probed)

At one acre and the declared parameters: generation ≈ 12 × 0.8 × 15.3 × 365 / 3.6 ≈ 14,892 kWh; export 50% ≈ 7,446 kWh × 8¢ ≈ 59,568¢; contracted 50% ≈ 7,446 kWh × 8¢ ≈ 59,568¢ (floor 120,000 × 0.4 × 0.5 = 24,000¢, non-binding at full output); total ≈ 119,136¢/yr. `energyNavDeltaCentsPerAcre = 540,000 + 120,000 − 900,000 − 90,000 = −330,000¢`. Simple payback ≈ 7.6 years on capital (≈8.3 including decommission), beyond the 365-day horizon. A single 365-day profit-seeking season therefore cannot repay the array; a "second year" needed to prove full payback is outside the declared horizon. The benchmark's least-loss ranking can still make this a rational defensive choice, but this audit does not claim profitability for any seed.

## Findings

- **SO-ECON-HORIZON (Low, economic)** — one-season NAV delta negative and payback beyond horizon; see `findings-and-fixes.md`.
- Runtime repeatability and invariant holding are **not re-probed**: no dispatcher run, no 365-day replay, no second-year settlement, no harness-fault probe.

[Back to index](README.md).
