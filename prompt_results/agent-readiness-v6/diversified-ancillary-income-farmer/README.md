# Diversified/ancillary-income farmer — agent readiness v6

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b22a8a34` (2026-11-28 01:32 UTC). Prior v6 deliverables were committed at `265dcc16` (2026-11-27 21:12); every claimed gap below was re-verified by direct reads after commits `d65e9624` and `b22a8a34`. Prior audit text is retained only as **historical** leads.

## Overall verdict: Partially functional

Technical support: Agritourism, field-to-energy, power export (canonical tool plus a registered alias sharing one settlement engine), biogas/digestate, ancillary/custom work and enterprise retirement reach real handlers with catalog/state-derived economics. Two accounting gaps remain **source-verified**: energy retirement can clear sites while a decommission payable is still unpaid (F18-01), and biogas settlement credits non-cash digestate inventory value to `other_income` (F18-02).

Economic viability: **Not verifiable from source alone.** Two offering/settlement cycles, caps and liabilities were not measured through a fixed-seed 365-day run; no runtime probe was run.

## Persona parameters and evidence policy

- Seed: `--seed 1` (persona parameter recorded; dispatcher run NOT executed).
- Ruleset: `standard`; livestock detail: `herd`; opening scenario: default/base opening state; horizon: 365 days (1460 ticks).
- Evidence classes used: **source-verified**, **committed-artifact**. No claim is labelled **runtime-probed**: no dispatcher probe, `bun test`, check chain, CLI/script run or live model provider was executed.
- Source-derived arithmetic can establish an impossibility; it cannot establish dispatcher success.

## Scope

Non-traditional farm income: agritourism, energy conversion/export, biogas, off-farm and custom work, and their NAV/liability effects. Crop/animal depth is out of scope except as an enterprise gate.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 0 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Agritourism | Fully functional by source | [stage-2-agritourism.md](stage-2-agritourism.md) |
| 3 | Field-to-energy | Fully functional by source | [stage-3-field-to-energy.md](stage-3-field-to-energy.md) |
| 4 | Biogas | Partially functional | [stage-4-biogas.md](stage-4-biogas.md) |
| 5 | Ancillary/custom work | Fully functional by source | [stage-5-ancillary-custom-work.md](stage-5-ancillary-custom-work.md) |
| 6 | Monetization, exit and NAV | Partially functional | [stage-6-monetization-exit-and-nav.md](stage-6-monetization-exit-and-nav.md) |
| 7 | Profit and repeatability | Not verifiable | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) |

## Top open issues

1. F18-01 (**Medium**) — With insufficient cash, `retire_enterprise target=energy` clears all `energySites` (so `diversifiedDecommissionLiabilityCents(state)` becomes zero) while `accounts_payable` still holds the unpaid balance; the result reports `unpaidDecommissionCents` but no state field or NAV bucket carries it.
2. F18-02 (**Medium**) — `settleBiogasRevenue` credits `other_income` for the digestate coproduct's book value without a matching production-cost charge, raising income and inventory value without cash.

## Now-fixed / re-verified fixed items

- No previously-open diversified v6 finding was resolved by commits `d65e9624` or `b22a8a34`; `diversification.ts` and `diversified-enterprises.ts` are unchanged since the prior audit, so F18-01 and F18-02 remain open. **source-verified.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
