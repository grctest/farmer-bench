# Stage 8 — Settlement and evidence over a fixed-seed season

## Scope

Does a fixed-seed 365-day year show the credit value actually landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What the seed-1 probe shows

| Step | Observed | Evidence class |
|---|---|---|
| `get_observation` at day 1 | `catalogues.ecosystemPrograms` present (3 programs, rates, prices, 3–5y terms); no `sales.ecosystem` slice | `runtime-probed` |
| `enroll_ecosystem_market_season` (5 ac, eco-carbon-cover) | `OK`; record `ECO-0-1-1`, `contractYears: 1`, `endsYearIndex: 1`; cash −1,750c | `runtime-probed` |
| `verify_ecosystem_credits` (no evidence) | `REJECTED`, `invalid_evidence`, `creditsIssued: 0` | `runtime-probed` |
| `verify_ecosystem_credits` (completed `plant` work order + log) | `OK`, `accepted: true`, `creditsIssued: 1.75`, `settlementQuoteCents: 3,150` | `runtime-probed` |
| `computeNav` before settle | `ecosystemCredits` holding 3,150 / forced 1,575 | `runtime-probed` |
| `settle_ecosystem_credits` | `OK`, `paymentCents: 3,150`, `cashDelta: +3,150`, ledger `cash`/`other_income`; NAV bucket drops to 0 | `runtime-probed` |
| second `settle_ecosystem_credits` | `ALREADY_SETTLED` | `runtime-probed` |
| `cancel_ecosystem_enrollment` after settle | `clawbackCents: 6,300`, `cashDelta: -6,300`, processor standing 50 → 49 | `runtime-probed` |
| last tick of the 365-day season | verified record still `verified`, `navEcosystem: 3,150`, no auto-settlement posting | `runtime-probed` |
| one night tick past the horizon (year 1) | `expired` + `Auto-settle` ledger row 3,150c, once-key `ecosystem:ECO-0-1-3:F-001:0`; extra night tick posts nothing more | `runtime-probed` |

## Is it real?

Yes: cash, NAV, buyer standing and the ledger all move; nothing is
notice-only in the manual path.

The one substantive gap is that the **auto-settlement path is not reachable
inside the 365-day season** (see
[stage-6-expiry.md](stage-6-expiry.md) and finding F1). The manual path is a
real, once-keyed value flow.

## Not executed / blocker

- No full 365-day tick loop was executed (the run's operational note caps
  probes at a small number of ticks). The season horizon was instead read from
  source (`SEASON_HORIZON_DAYS = DAYS_PER_CROP_YEAR = 365`) and the boundary was
  probed with real night ticks at the final season tick and at year 1 day 1.
- Caller-supplied price: `settle_ecosystem_credits` rejects `priceCents` /
  `creditPriceCents` with `VALIDATION_ERROR` (additional properties), exactly
  as required; the engine quote is used.

## Evidence

- `lat.md/marketing-channels.md#Ecosystem markets`
- `lat.md/environmental-systems.md`
- `lat.md/community-welfare.md`
- `lat.md/scoring.md#NAV and outcomes`
- `src/farmbench/engine/ecosystem-markets.ts`
- `src/farmbench/engine/financial-lifecycle.ts`
- `src/farmbench/engine/scoring.ts`
- `runtime-probed`: full seed-1 probe output in `probes/`.
