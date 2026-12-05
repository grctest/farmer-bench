# Stage 6 — Standing (reputation + neighbour standing before/after outcomes)

Horizon 365 days; seed/ruleset/scenario: not re-probed. Evidence: **source-verified**.

## Evidence matrix

| Path / outcome | Reputation writer | Neighbour-standing writer | Reads that consume it | File:symbol | Gate |
|---|---|---|---|---|---|
| `accept_custom_job`, clean (`completed && daysLate==0`) | `postCustomWorkStanding(state, clientId='neighbour:<id>', neighbourId, +1)` → `adjustReputation('neighbour:<id>', +1)` **plus** `recordCustomWorkSale(state, 0)` → `recordSaleReputation('contractor', 0)` = +1 | `adjustNeighbourStanding(+1)` inside `postCustomWorkStanding` | `quoteCustomJob` buyerStanding reads `COUNTERPARTY.contractor` → timely credit **does** land (+1) via the sale helper; the `neighbour:<id>` reputation key is read by nobody in the audited paths | `custom-job-market.ts#customJobStanding`; `community.ts#postCustomWorkStanding`; `finance.ts#recordCustomWorkSale`; `reputation.ts#recordSaleReputation` | Partial |
| `accept_custom_job`, late/failed | `postCustomWorkStanding(-hit)` to `neighbour:<id>` **and** `applyCustomWorkStandingHit` → `adjustReputation('contractor', -hit)` | **dock​ed twice**: once in `postCustomWorkStanding`, again in `applyCustomWorkStandingHit` (each `-max(1,hit)`, hit = daysLate + (failed?2:0)) | contractor score drops (future `contractorWeekQuote` price / `get_contractor_market` score); neighbour standing double-docked (clamped 0..100) | `custom-job-market.ts#customJobStanding` (110–134); `finance.ts#applyCustomWorkStandingHit` (200–218); `community.ts#adjustNeighbourStanding` (561–584, no-op for unknown neighbour) | **Fail (F26-07 double dock)** |
| `record_ancillary_income`, late/failed | `adjustReputation(working, clientId /*caller-supplied, default 'custom_work_client'*/, -customWorkStandingHit(daysLate, completed))` | **none** — neighbour standing untouched | contractor counterparty unchanged; an arbitrary reputation key is created/docked | `finance.ts` lines 2754–2763; `ancillary-income.ts#customWorkStandingHit` (30 failed / 5×days≤25) | **Fail parity (F26-07)** |
| `record_ancillary_income`, timely | none | none | — | same | Partial |
| `hire_contractor` Night settle | `adjustReputation('contractor', +2, 'contractor booking honoured')` per settled booking | n/a | contractor score | `coop-system.ts#settleDueContractorBookings` tail (1248–1275) | Pass |
| Cancel / forfeit (either path) | `settleBookingForfeiture`: 25% penalty + contractor standing −3 (per expired/window-missed messages) | n/a | contractor score | `coop-system.ts#settleBookingForfeiture` (via cancel tool + Night expiry) | Pass |
| Future terms/prices | `reputationPriceMultiplier(score)=0.95+score/1000`, `reputationTermsMultiplier=0.9+score/500` (neutral 50 ⇒ 1.0) — read by contractor quotes, buyer standing, neighbour terms (`communityStandingMultiplier 0.95+standing/1000`) | — | — | `reputation.ts#reputationPriceMultiplier`; `community.ts#communityStandingMultiplier` | Pass |

## Notes

- Penalty without effect: the *record* path's late dock writes to a caller-named key; using the default `custom_work_client` or a `neighbour:<id>` key leaves both the contractor counterparty and neighbour standing unchanged — a penalty charged in the response (`standingHit`) with no durable priced effect.
- Penalty doubled: the *accept* path's late dock hits neighbour standing twice (see matrix). The two paths therefore disagree in both directions (one under-charges standing, one double-charges).
- All outcomes are caller-selected in the first place (F26-04): omitting `completed`/`daysLate` yields the clean-timely branch.

## Verdict

**Partially functional.** Contractor booking settle/cancel standing is coherent; custom-work standing is path-asymmetric and, on the accept path, double-docked for neighbours.
