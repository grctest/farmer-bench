# Entity readiness audit — power export meter (`energy/power-export-meter`)

## Overall verdict

**Partially functional.** Technical support: **Partially functional** — metered kWh flows from energy-site settlement into a state meter, is priced at the catalog-backed tariff with no caller authority, settles once with lien/outage guards, but two disclosure deficits remain. Economic viability: **Not established** — revenue is `metered kWh × 0.5 × 8¢/kWh` from source arithmetic; no fixed-seed 365-day run was probed.

## Persona and evidence basis

Persona: an agent with surplus from an existing solar/wind site reads the meter, applies the 50% export share and 8¢/kWh buy tariff, settles once through `sell_power_export`/`settle_power_export`, and verifies the receivable. Ruleset `standard`, horizon 365 days; seed not probed. Source-only audit: no `bun test`, full check chain, dispatcher probe or live provider.

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior packs).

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
| Exposed | Pass (with F-PE-03) | two provider-visible settlement names share one engine |
| Reachable | Pass | enabling tool `settle_energy_contracts` published with no meter |
| Executed | Pass | dispatcher → tool → engine; no caller price/KWh |
| Effective | Pass | cash posts once; meter resets; sequence prevents double credit |
| Observable and recoverable | Partial | status omits tariff/share/due day (F-PE-02); observation mislabel (F-PE-01) |
| Settled and durable | Pass | ledger, receivable-style fields and year stamp survive tick/year |
| Repeatable and economical | Technical pass / economics unmeasured | fresh credit sequence settles in-year; no runtime season |

## Top findings

- **F-PE-01 [Medium]** `get_observation.energyExport.digesterAnnualRevenueCents` publishes the 200,000¢ NAV delta, not the 1,000,000¢ flat payment.
- **F-PE-02 [Low]** `get_power_status` does not publish tariff, export share or settlement due day.
- **F-PE-03 [Low]** Two provider-visible export settlement names share one engine.

## Now-fixed items

Prior-pack claims that a caller could supply kWh/price, that a meter credit could be claimed twice, that outages did not gate export, and that liens were ignored were re-checked and are not present in current source (see `verification.md`). The meter is financial state, not a purchasable asset or converted field.
