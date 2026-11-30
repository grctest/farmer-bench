# Audit index — Power export meter (renewed 2026-11-30)

**Overall verdict: Fully functional.** Technical support: get_power_status publishes the full export picture; single settlement with outage, lien and double-credit gates. Economic result: Economic viability not established; the field-conversion claim is withdrawn.

**Core gap:** F-PE-03 is a Low provider-surface alias note only.

**Renewal note.** Source-only renewal on 2026-11-30 against current `src/farmbench`. Evidence labels: **source-verified** (direct current-source read), **committed-artifact** (prior dated report), **runtime-probed** (none), **historical** (superseded). No live provider, full suite or `bun test` was run.

## Renewal (current source, 2026-11-30)

Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/power-system.ts#powerExportQuoteCents`.

Verdict after renewal: **Fully functional**. Core-gap summary: F-PE-03 is a Low provider-surface alias note only.

## Stages

- [Stage 01 — Identity and metering authority — Power export meter](stage-01-identity-metering-authority.md)
- [Stage 02 — Meter crediting from an upstream site — Power export meter](stage-02-meter-crediting.md)
- [Stage 03 — Quote and price authority — Power export meter](stage-03-quote-price-authority.md)
- [Stage 04 — Settlement and once-only posting — Power export meter](stage-04-settlement-once-only.md)
- [Stage 05 — Enabling tools and phase gates — Power export meter](stage-05-enabling-tools-phase-gates.md)
- [Stage 06 — Outage and grid interaction — Power export meter](stage-06-outage-grid-interaction.md)
- [Stage 07 — Observation and alerts — Power export meter](stage-07-observation-alerts.md)
- [Stage 08 — Failure modes and recovery — Power export meter](stage-08-failure-modes-recovery.md)
- [Stage 09 — Profit, invariants and repeatability — Power export meter](stage-09-profit-invariants-repeatability.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Findings and verification

- [Ranked open findings, resolved items and regression scenarios](findings-and-fixes.md)
- [Source-read verification record](verification.md)
