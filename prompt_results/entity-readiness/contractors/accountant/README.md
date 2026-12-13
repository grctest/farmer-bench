# Accountant (`accountant`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-13-accountant.md`
Evidence base: **source-only**; no runtime probe. Fixed setup for any future probe: seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days.

## Overall verdict

**Partially functional.**

- **Technical result: Partially functional.** The specialist exists (20,000c, 5-day lag, 0.88/0.02, no conflict, finance topic), the fee posts once to `professional_fees`, the Night reply produces a quality-gated cash-flow projection plus tax-election and tax-filing markers, the lender package resolves the projection artifact against persisted truth, and cancellation refunds. Defects: the reply writes the year's tax election and filed-return markers itself (pre-empting `set_tax_election`/`file_tax_return` and their validation/window), the projection key is yearless so old projections satisfy later years, and a `seek_second_opinion` reply cannot be resolved for the accountant.
- **Economic result: Not established.** No seeded run; the 20,000c cost versus improved lender terms/tax outcome is not measured from source.

Runtime behaviour: **not re-probed.**

## Index

| Document | Section-3 stage |
|---|---|
| [stage-01-identity-discovery.md](stage-01-identity-discovery.md) | 1. Identity, service ID and discovery |
| [stage-02-what-it-does.md](stage-02-what-it-does.md) | 2. What it does versus what it records |
| [stage-03-best-time.md](stage-03-best-time.md) | 3. Best time to engage |
| [stage-04-worst-time-lag.md](stage-04-worst-time-lag.md) | 4. Worst time and lag consequences |
| [stage-05-booking-capacity.md](stage-05-booking-capacity.md) | 5. Booking, lead time and capacity |
| [stage-06-pricing-reputation.md](stage-06-pricing-reputation.md) | 6. Pricing and reputation |
| [stage-07-quality-gates.md](stage-07-quality-gates.md) | 7. Service quality and gates |
| [stage-08-cancellation-failure.md](stage-08-cancellation-failure.md) | 8. Cancellation, penalties and failure modes |
| [stage-09-interactions.md](stage-09-interactions.md) | 9. Interaction with fields, herds, machines and staff |
| [stage-10-settlement-ledger-nav.md](stage-10-settlement-ledger-nav.md) | 10. Settlement, ledger and NAV |
| [stage-11-standing.md](stage-11-standing.md) | 11. Standing and reputation |
| [stage-12-profit-repeatability.md](stage-12-profit-repeatability.md) | 12. Profit and repeatability |
| [stage-13-invariants-durability.md](stage-13-invariants-durability.md) | 13. Invariants, guard paths and 365-day durability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with fixes and regression scenarios |
| [verification.md](verification.md) | What was and was not verified |

## Finding counts

Critical 0 · High 0 · Medium 4 · Low 4. See [findings-and-fixes.md](findings-and-fixes.md).

## Published terms checked against source

| Term | Prompt | Source | Match |
|---|---|---|---|
| Specialist id / label | `accountant` / "Accountant" | `consultation.ts:61-68` | yes |
| Fee / lag | 20,000c / 5 days | `consultation.ts:61-68` | yes (exact catalog fee) |
| Accuracy / bias / conflict | 0.88 / 0.02 / none | `consultation.ts:61-68` | yes |
| Topic | `finance` | `consultation.ts:158-167` | yes |
| Cash-flow projection | lender-bound artifact | `consultation.ts:585-620`; `lender.ts:1594-1616` (resolve) | yes |
| Projection quality floor | not stated | `MIN_PROJECTION_QUALITY = 0.5` (`consultation.ts:140`) | source-defined |
| Brief / caps | 12 chars / 24 / 6 | `consultation.ts:95-103,306-398` | yes (ACT-03 for the lifetime cap) |

## Design context read

Non-test Markdown under `lat.md/` plus root `README.md` and `CHANGELOG.md`, with emphasis on `providers.md`, `finance.md`, `finance-night.md`, `information-programs.md`, `compliance-trade.md`, `scheduler.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md` and `tool-plumbing.md`. Semantic `lat search` was unavailable; navigation used direct reads.
