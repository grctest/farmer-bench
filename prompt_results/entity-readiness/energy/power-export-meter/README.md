# Entity readiness audit — power export meter (`power-export-meter`, energy)

## Overall verdict

**Partially functional.** Technical support: **Partially functional** (state-metered 50%/8¢ export posting is real and caller-proof; grid-down settlement, outage state loss, absent lien guard and duplicate tools break durability). Economic viability: **positive incremental cash conditional on an upstream site** by source-derived arithmetic; standalone meter has no capital, so no independent season profitability can be measured.

## Persona and evidence basis

Adopted persona: an agent with surplus power from an existing solar/wind site settling one export balance. Fixed seed: published run seed; no dispatcher probe executed. Ruleset: `standard`. Opening scenario: canonical opening has **no** power seam or energy site — the meter only appears after `settleEnergyContracts` credits it or a generator is installed. Horizon: 365 days / 4 phases. Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed** (none). No runtime success claimed.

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

- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Results by gate

| Gate | Result | Basis |
|---|---|---|
| Exposed | Partial | three tools registered once each, but two duplicate export actions (F-08) |
| Reachable | Partial | no meter prerequisite; first enabling tool `settle_energy_contracts` |
| Executed | Pass | dispatcher → handler → `settlePowerExport` → ledger |
| Effective | Pass | quote/settle both read state meter; caller price/kWh ignored |
| Observable and recoverable | Partial | raw meter published; no price/share/due-day disclosure; grid-down not signalled |
| Settled and durable | Partial | cash posts once per meter balance, but outage wipes it (F-02) and liens ignored (F-04) |
| Repeatable and economical | Partial | totals persist only if no outage; year stamp never read (F-14) |

## Top findings

- **F-02 [High]** `power-system.ts#reportGridOutage` discards every export meter field.
- **F-03 [High]** `power-system.ts#settlePowerExport` posts cash with the grid down.
- **F-04 [High]** no `lienSaleGuard` on export proceeds.
- **F-08 [Medium]** `sell_power_export` and `settle_power_export` are duplicate settlement actions; opportunity names the wrong tool.
- **F-14 [Medium]** `lastExportYearIndex`/`lastExportDay` are written but never read.

The meter is **power-system state**, not a purchasable asset and not a converted field: `ENERGY_TECHNOLOGIES` contains only `solar`/`wind`. The power-continuity NAV bucket is confirmed neutral with no producer. No runtime success claimed.
