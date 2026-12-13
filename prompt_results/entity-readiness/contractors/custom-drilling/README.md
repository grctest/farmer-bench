# Custom drilling (`drill`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-09-custom-drilling.md`
Evidence base: **source-only**; no runtime probe was run. Fixed setup for any future probe: seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days.

## Overall verdict

**Partially functional.**

- **Technical result: Partially functional.** The `drill` service is exposed once, is priced by the seeded pool/Gaussian share/2.5x ceiling curve, can be booked inside an eight-week window, is settled once at Night, and its enabling `plant_field` order validates the booking id, field, window and written terms. But the contractor crew never substitutes for owned equipment or an operator (the enabling order still needs an owned machine and operator), and a completed drilling can be kept while the booking is cancelled or forfeited at the 25% penalty instead of the locked cost.
- **Economic result: Not established.** No seeded 365-day run was executed. Source shows the 2,800c/acre base is reference pricing only and that the 25% cancellation-after-use path dominates a booking's economics if exploited, but profitability of the service cannot be asserted from source.

Runtime behaviour: **not re-probed.**

## Index

| Document | Section-3 stage |
|---|---|
| [stage-01-identity-discovery.md](stage-01-identity-discovery.md) | 1. Identity, service ID and discovery |
| [stage-02-what-it-does.md](stage-02-what-it-does.md) | 2. What it does versus what it records |
| [stage-03-seasonal-windows.md](stage-03-seasonal-windows.md) | 3. Best and worst time to hire |
| [stage-04-booking-capacity.md](stage-04-booking-capacity.md) | 4. Booking, lead time and capacity |
| [stage-05-pricing-reputation.md](stage-05-pricing-reputation.md) | 5. Pricing, rate curves and reputation |
| [stage-06-service-quality.md](stage-06-service-quality.md) | 6. Quality of service and enabling gates |
| [stage-07-cancellation-failure.md](stage-07-cancellation-failure.md) | 7. Cancellation, penalties and failure modes |
| [stage-08-interactions.md](stage-08-interactions.md) | 8. Fields, herds, machines and staff |
| [stage-09-settlement-ledger-nav.md](stage-09-settlement-ledger-nav.md) | 9. Settlement and ledger/NAV |
| [stage-10-standing-reputation.md](stage-10-standing-reputation.md) | 10. Standing and reputation consequences |
| [stage-11-observation.md](stage-11-observation.md) | 11. Observation and the next enabling tool |
| [stage-12-profit-invariants.md](stage-12-profit-invariants.md) | 12. Profit, invariants and repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with fixes and regression scenarios |
| [verification.md](verification.md) | What was and was not verified |

## Finding counts

Critical 0 · High 2 · Medium 5 · Low 5. See [findings-and-fixes.md](findings-and-fixes.md).

## Published terms checked against source

| Term | Prompt | Source | Match |
|---|---|---|---|
| Service id / label | `drill` / "Custom drilling" | `contractor-capacity.ts:32-58` (`CONTRACTOR_SERVICE_IDS`, `CONTRACTOR_SERVICE_LABELS`) | yes |
| Base rate | 2,800c/acre | `contractor-capacity.ts:60-71` (`BASE_RATE_CENTS.drill`) | yes |
| Peak week / spread | 6 / 3 weeks | `contractor-capacity.ts:73-87`, `:87` (`PEAK_WEEK.drill`, `SEASON_SPREAD_WEEKS`) | yes |
| Base pool | 20 crew-days | `contractor-capacity.ts:89-100` (`BASE_POOL_CREW_DAYS.drill`) | yes |
| Rate ceiling | 2.5x = 7,000c/acre | `commercial-helpers.ts:13` (`CONTRACTOR_RATE_CEILING_MULTIPLE`) | yes |
| Cancellation | 25% | `contractor-capacity.ts:102` (`CONTRACTOR_CANCELLATION_PCT`) | yes |
| Reputation factor | 0.8 + standing/250 | `contractor-capacity.ts:499-522` (`reputationAdjustedContractorCapacityPct`) | yes |
| Booking scan | prompt says 9 weeks | `hire-contractor.ts:495` (`startWeek > currentWeek + 7`) | **no - 8 weeks** (DRL-08) |

## Design context read

Non-test Markdown under `lat.md/` plus root `README.md` and `CHANGELOG.md`, with emphasis on `machinery-labor.md`, `scheduler.md`, `simulation.md`, `crops.md`, `crop-operations.md`, `weather.md`, `land-water.md`, `catalog-domains.md`, `catalog.md`, `events-markets.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md` and `tools.md`. Semantic `lat search` was not available in this environment; navigation used direct reads.
