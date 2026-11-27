# Entity readiness audit — power export meter (`power-export-meter`, energy)

## Overall verdict

**Fully functional** — Technical support: **Fully functional on source evidence — metering, 8¢/kWh quote, once-only settlement, lien and outage gates are all live; two Low observation/alias caveats and one shared observation mislabel are documented.** Economic viability: **Not established — export credit is source-derived kWh × 0.5 × 8¢; no fixed-seed season was probed and no entity-specific profit is claimed.**.

## Persona and evidence basis

Persona: agent with surplus from an existing solar/wind site in a 365-day `standard` season; the meter is financial state, not an energy strategy. Fixed seed and opening scenario were not probed. Prior packs were consulted only after source findings were formed; their stale claims (unwired lien guard, caller price exposure, missing export tools) do not reproduce on current source.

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
| Exposed | Pass | canonical and alias export tools each registered once with closed schemas |
| Reachable | Pass | site settlement prerequisite and M/A/E phase enforced |
| Executed | Pass | dispatcher → handler → one engine settlement |
| Effective | Pass | state-derived kWh, tariff, cash and meter zeroing |
| Observable and recoverable | Partial | meter readable across tools; status/tariff gap and mislabel (F-PE-01/02) |
| Settled and durable | Pass | cash, receivable, sequence and NAV survive tick/year |
| Repeatable and economical | Technical pass / economics unmeasured | no runtime 365-day probe |

## Top findings

- **F-PE-01 [Medium]** `buildObservation` mislabels the digester NAV delta as annual revenue in the export slice
- **F-PE-02 [Low]** `get_power_status` does not publish tariff, export share or a settlement due day
- **F-PE-03 [Low]** Two provider-visible export settlement names share one engine

A standing export claim that never settles is not present on current source; the meter is zeroed and the credit sequence stamped on settlement.
