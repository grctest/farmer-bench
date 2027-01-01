# Custom baling contractor — entity readiness audit

Prompt: `prompts/plan-prompt/contractors-05-custom-baling.md`.
Re-derived from the current source tree on 2026-12-28. Source-only audit: no
fixed-seed dispatcher probe was executed (no runtime-probed claims).

## Verdict

**Fully functional (technical support); economic result not re-probed.**

- **Technical support:** the `baling` service is exposed once, its 1400¢/acre
  base, 24-week peak, 3-week spread, 30-crew-day pool, 2.5× rate ceiling,
  25% cancellation penalty and 0.8–1.2 reputation factor are live, and the hire
  is honestly recorded-only. All nine findings (CB-AUD-01..09) were
  implemented at the root cause and verified by targeted regression tests:
  quote/charge parity, standing-out-of-price pricing, NPC-share enforcement,
  observation parity, post-settlement crew-day persistence, the swath/curing
  join, the `bale_straw` shortfall hint, public discovery anchors/docs, bounded
  crew-day markers, and the recorded-only next-action hint. Details in
  [findings-and-fixes.md](findings-and-fixes.md) and
  [verification.md](verification.md).
- **Economic result:** not re-probed. No fixed-seed 365-day run was executed;
  source arithmetic alone does not establish this service's profitability. The
  hire is recorded-only, so it has no production value unless the farmer runs
  the `manage_forage` curing/baling path as well.

## Audit fixture recorded

- Seed proposed for a future probe: `custom-baling-audit-2026`.
- Ruleset: default Engine ruleset (`buildStartingState` from
  `src/farmbench/engine/scenario.ts`).
- Opening scenario: default opening state via
  `src/farmbench/engine/scenario.ts#buildStartingState`.
- Horizon: one 365-day crop year (1,460 ticks).
- Runtime status: **not probed**. All source claims are `source-verified`;
  committed tests/docs are `committed-artifact`; no `runtime-probed` claim is
  made.

## Report contents

- [verification.md](verification.md) — anchor and documentation verification matrix.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, fixes, regression scenarios.
- [stage-01-identity-and-discovery.md](stage-01-identity-and-discovery.md)
- [stage-02-recorded-only.md](stage-02-recorded-only.md)
- [stage-03-seasonal-capacity.md](stage-03-seasonal-capacity.md)
- [stage-04-booking-capacity.md](stage-04-booking-capacity.md)
- [stage-05-pricing-reputation.md](stage-05-pricing-reputation.md)
- [stage-06-quality-gates.md](stage-06-quality-gates.md)
- [stage-07-cancellation-failures.md](stage-07-cancellation-failures.md)
- [stage-08-fields-herds-machines-staff.md](stage-08-fields-herds-machines-staff.md)
- [stage-09-settlement-ledger-nav.md](stage-09-settlement-ledger-nav.md)
- [stage-10-standing-reputation.md](stage-10-standing-reputation.md)
- [stage-11-observation-next-tool.md](stage-11-observation-next-tool.md)
- [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)

## Method

- Read the current `lat.md/` docs, root `README.md`/`CHANGELOG.md`, then traced
  `TOOL_REGISTRY` → schema/availability → handler → engine → Night → observation
  → ledger/NAV → invariants from source.
- Every material claim carries one of: `source-verified`, `committed-artifact`,
  `runtime-probed`, `historical`.
- Resolved items named in the prompt were re-verified and are not re-reported as
  open: `get_machinery_status` publishes `weeks`/`nextAvailableWeek`;
  `externalLaborAllowed` hides `hire_contractor`; Night cash-affordability
  deferral/forfeiture is live in `src/farmbench/engine/coop-system.ts`.
