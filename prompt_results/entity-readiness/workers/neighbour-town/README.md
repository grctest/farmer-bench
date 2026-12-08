# neighbour-town (Milltown) entity audit

Entity: `neighbour-town` — Milltown, a `town` neighbour 2.5 km south (`src/farmbench/catalog/data/community/neighbours.json:50-60`), eligible for donations because `town` is in `DONATION_COUNTERPARTY_KINDS` (`src/farmbench/engine/community.ts:94-97`).

Evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime behaviour is **not re-probed**.

## Overall verdict

**Partially functional.**

- **Technical support:** the donation outlet is complete end to end — eligibility derived from catalog kind, owner authorization, phase window, daily cap, replay guard, food-safety gate, durable receipt and mirrored standing. The Night complaint path has the same reputation-mirror gap as other neighbours.
- **Economic result:** donation standing is deliberately neutralized in NAV, and a town cannot trade, so Milltown standing changes almost no priced variable. Donation economics are a bounded non-cash goodwill trade, not an income stream.

## Enhancement pass

Verdict unchanged: **Partially functional**. Counts across the 4 original findings: confirmed 1,
corrected 3 (NT-01 targeting, NT-02 scope, NT-04 tail premise), invalidated 0, new 0. Details in
[findings-and-fixes.md](findings-and-fixes.md#enhancement-pass-summary) and
[verification.md](verification.md#enhancement-pass).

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

- [findings-and-fixes.md](findings-and-fixes.md) — 2 Medium, 2 Low.
- [verification.md](verification.md)

## Documents consulted

`lat.md/community-welfare.md`, `lat.md/land-water.md`, `lat.md/marketing-channels.md`, `lat.md/finance-night.md`, `lat.md/compliance-trade.md`, plus the prompt and shared brief.
