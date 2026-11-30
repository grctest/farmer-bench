# Entity-readiness audit index — Power export meter (`energy/power-export-meter`)

**Overall verdict: Fully functional (technical support). Economic viability: Not established.**

- **Technical support:** One export meter is financial state, not a purchasable asset or converted field. Metered kWh from an energy-site settlement is priced at the catalog-backed 8¢/kWh buy tariff through a 50% export share, settles once with sequence/outage/lien guards, and is disclosed in `get_power_status`/`get_observation`. All seven gates pass; the only remaining finding is a Low dual-name alias note.
- **Economics:** Revenue is `metered kWh × 0.5 × 8¢/kWh`, **source-verified** from state; no fixed-seed 365-day run was probed, so profitability is not claimed.
- **Audit record:** seed `not executed (source-only)`; ruleset `standard`; opening scenario `agent with surplus from an existing solar/wind site settles the export meter once`; horizon `365 days plus a second year (not run)`.
- **Evidence policy:** **source-verified** by direct reads of current `src/` and non-test `lat.md/`; **runtime-probed** none; prior pack is **committed-artifact / historical**. No source, test, catalog, config, prompt or `lat.md/` file was modified.

## Findings summary

| ID | Severity | Status | Finding |
| --- | --- | --- | --- |
| F-PE-03 | Low | open | Two provider-visible export settlement names share one engine |

## Now-fixed / resolved

- **F-PE-01 (prior Medium) — observation mislabeled the digester NAV delta as annual revenue: RESOLVED.** `observe-views.ts:793-795` publishes the true flat payment; source-verified.
- **F-PE-02 (prior Low) — `get_power_status` omitted tariff/share/due day: RESOLVED.** `operations.ts:1040-1044` now publishes `exportQuote: powerExportQuoteCents(state)`, `gridExportShare: ENERGY_GRID_EXPORT_SHARE`, `settlementDueDay: ENERGY_SETTLEMENT_DAYS`, `lastExportDay`, `enablingTool: 'settle_power_export'`. Source-verified.
- **Prior caller-supplied kWh/price, double credit, outage and lien claims: RESOLVED.** Caller args echoed in `ignoredArgs` (`diversification.ts:254-258,318-322`); monotonic `exportCreditSequence`/`lastExportSequence` guard (`power-system.ts:501-521`); meter reset (:564); `GRID_DOWN` gate (:490-500); `powerExportLienBlock` (`diversification.ts:75-88,259-271`). `ENERGY_TECHNOLOGIES` is only `['solar','wind']` (`diversified-enterprises.ts:77`).

## Stage index

1. [Stage 01 — Identity and metering authority](stage-01-identity-metering-authority.md)
2. [Stage 02 — Meter crediting from an upstream site](stage-02-meter-crediting.md)
3. [Stage 03 — Quote and price authority](stage-03-quote-price-authority.md)
4. [Stage 04 — Settlement and once-only posting](stage-04-settlement-once-only.md)
5. [Stage 05 — Enabling tools and phase gates](stage-05-enabling-tools-phase-gates.md)
6. [Stage 06 — Outage and grid interaction](stage-06-outage-grid-interaction.md)
7. [Stage 07 — Observation and alerts](stage-07-observation-alerts.md)
8. [Stage 08 — Failure modes and recovery](stage-08-failure-modes-recovery.md)
9. [Stage 09 — Profit, invariants and repeatability](stage-09-profit-invariants-repeatability.md)

- [Findings and fixes](findings-and-fixes.md) · [Verification](verification.md)

## Results by gate

| Gate | Result | Basis |
| --- | --- | --- |
| Exposed | Pass (F-PE-03 Low) | two provider-visible settlement names share one engine |
| Reachable | Pass | enabling tool `settle_energy_contracts` published with no meter |
| Executed | Pass | dispatcher → tool → engine; no caller price/kWh |
| Effective | Pass | cash posts once; meter resets; sequence prevents double credit |
| Observable and recoverable | Pass | tariff/share/due day now disclosed (F-PE-02 resolved) |
| Settled and durable | Pass | ledger and year stamp survive tick/year |
| Repeatable and economical | Technical pass / economics unmeasured | fresh credit settles in-year; no runtime season |

The meter is financial state, not a purchasable asset or converted field. The optional `extendedSystems.power.availabilityFactor` NAV bucket is neutral (no producer).
