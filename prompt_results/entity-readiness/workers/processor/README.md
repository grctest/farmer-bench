# processor counterparty entity audit

Entity: `processor` — the `COUNTERPARTY.processor` reputation key for welfare/quality standing (`src/farmbench/engine/reputation.ts:18-42`), used by the processor delivery outlet `send_to_processing` (`src/farmbench/tools/registry/markets.ts:1301-1341`).

Evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime behaviour is **not re-probed**.

## Overall verdict

**Fully functional.**

- **Technical support:** the key exists and is pre-seeded, is read through the single buyer-standing authority, prices payout and settlement terms, is moved by welfare and clawback writers, is disclosed in buyer terms and the reputation list, and rejects invalid deliveries with specific codes.
- **Economic result:** welfare-driven standing can improve processor terms and payout within a bounded band; no run was executed, so processor profitability is not established.

## Stage documents

- [stage-1-identity-catalog.md](stage-1-identity-catalog.md)
- [stage-2-discovery-interaction.md](stage-2-discovery-interaction.md)
- [stage-3-standing-effect.md](stage-3-standing-effect.md)
- [stage-4-spatial-setback.md](stage-4-spatial-setback.md)
- [stage-5-reputation-consequences.md](stage-5-reputation-consequences.md)
- [stage-6-observation-alerts.md](stage-6-observation-alerts.md)
- [stage-7-failure-recovery.md](stage-7-failure-recovery.md)
- [stage-8-profit-invariants-repeatability.md](stage-8-profit-invariants-repeatability.md)

## Index

- [findings-and-fixes.md](findings-and-fixes.md) — 4 Low.
- [verification.md](verification.md)

## Documents consulted

`lat.md/community-welfare.md`, `lat.md/marketing-channels.md`, `lat.md/compliance-trade.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, plus the prompt and shared brief.
