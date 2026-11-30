# Audit index — Veterinarian (renewed 2026-11-30)

**Overall verdict: Partially functional.** Technical support: Dedicated vet-engine module owns the procedure contract and is wired into the public `call_vet` handler. Economic result: No profitability claim; advisory readiness remains partial.

**Core gap:** S-03 (no ready-reply advisory alert) and S-04 (silent forfeiture on cancel) remain Medium.

**Renewal note.** Source-only renewal on 2026-11-30 against current `src/farmbench`. Evidence labels: **source-verified** (direct current-source read), **committed-artifact** (prior dated report), **runtime-probed** (none), **historical** (superseded). No live provider, full suite or `bun test` was run.

## Renewal (current source, 2026-11-30)

Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`, `src/farmbench/engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD`.

Verdict after renewal: **Partially functional**. Core-gap summary: S-03 (no ready-reply advisory alert) and S-04 (silent forfeiture on cancel) remain Medium.

## Stages

- [Stage 1: Identity, specialist ID and discovery — Veterinarian](stage-01-identity-discovery.md)
- [Stage 2: What it actually does versus what it only records — Veterinarian](stage-02-real-vs-recorded.md)
- [Stage 3: Best and worst time to hire: lag windows and escalation — Veterinarian](stage-03-lag-windows.md)
- [Stage 4: Booking, lead time and capacity — Veterinarian](stage-04-booking-capacity.md)
- [Stage 5: Pricing, rate curves and reputation — Veterinarian](stage-05-pricing-reputation.md)
- [Stage 6: Quality of service and enabling-tool gates — Veterinarian](stage-06-enabling-gates.md)
- [Stage 7: Cancellation, penalties and failure modes — Veterinarian](stage-07-cancellation-failures.md)
- [Stage 8: Interaction with fields, herds, machines and staff — Veterinarian](stage-08-cross-domain.md)
- [Stage 9: Settlement and ledger/NAV — Veterinarian](stage-09-settlement-nav.md)
- [Stage 10: Standing and reputation consequences — Veterinarian](stage-10-standing.md)
- [Stage 11: Observation and the next enabling tool — Veterinarian](stage-11-observation.md)
- [Stage 13: Profit, invariants and repeatability — Veterinarian](stage-13-profit-repeatability.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Findings and verification

- [Ranked open findings, resolved items and regression scenarios](findings-and-fixes.md)
- [Source-read verification record](verification.md)
