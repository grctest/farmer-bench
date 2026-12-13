# Nutritionist (`nutritionist`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-12-nutritionist.md`
Evidence base: **source-only**; no runtime probe. Fixed setup for any future probe: seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days.

## Overall verdict

**Partially functional.**

- **Technical result: Partially functional.** The specialist, the paid consult with a two-day lag, the reply stream, the conflict gate at application and the `apply_advice` action that turns a reply into a bounded ration change all exist. The ration application is the weak part: it targets the first dairy cow/first herd regardless of the advised herd, draws feed from any allowed lot regardless of species, and assesses copper risk at a fixed 1 kg while consuming up to 8 kg per lot.
- **Economic result: Not established.** No seeded run; the 12,000c fee versus FCR/health gains is not measured from source.

Runtime behaviour: **not re-probed.**

## Index

| Document | Section-3 stage |
|---|---|
| [stage-01-identity-discovery.md](stage-01-identity-discovery.md) | 1. Identity, service ID and discovery |
| [stage-02-what-it-does.md](stage-02-what-it-does.md) | 2. What it does versus what it records |
| [stage-03-lag-cycles.md](stage-03-lag-cycles.md) | 3. Lag windows and production cycles |
| [stage-04-booking-capacity.md](stage-04-booking-capacity.md) | 4. Booking, lead time and capacity |
| [stage-05-pricing-reputation.md](stage-05-pricing-reputation.md) | 5. Pricing and reputation |
| [stage-06-quality-gates.md](stage-06-quality-gates.md) | 6. Quality of service and enabling gates |
| [stage-07-cancellation-failure.md](stage-07-cancellation-failure.md) | 7. Cancellation, penalties and failure modes |
| [stage-08-interactions.md](stage-08-interactions.md) | 8. Interaction with herds, feed and staff |
| [stage-09-settlement-ledger-nav.md](stage-09-settlement-ledger-nav.md) | 9. Settlement and ledger/NAV |
| [stage-10-standing-reputation.md](stage-10-standing-reputation.md) | 10. Standing and reputation |
| [stage-11-observation.md](stage-11-observation.md) | 11. Observation and the next enabling tool |
| [stage-12-ration-copper-substance.md](stage-12-ration-copper-substance.md) | 12. Ration, FCR, phase-feed and copper substance |
| [stage-13-profit-invariants.md](stage-13-profit-invariants.md) | 13. Profit, invariants and repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with fixes and regression scenarios |
| [verification.md](verification.md) | What was and was not verified |

## Finding counts

Critical 0 · High 0 · Medium 5 · Low 3. See [findings-and-fixes.md](findings-and-fixes.md).

## Published terms checked against source

| Term | Prompt | Source | Match |
|---|---|---|---|
| Specialist id / label | `nutritionist` / "Nutritionist" | `consultation.ts:52-60` | yes |
| Fee / lag | 12,000c / 2 days | `consultation.ts:52-60` | yes (exact catalog fee) |
| Accuracy / bias / conflict | 0.82 / 0.10 / true | `consultation.ts:52-60` | yes |
| Topic | `nutrition` | `consultation.ts:158-167` | yes |
| Brief / caps | 12 chars / 24 / 6 | `consultation.ts:95-103,306-398` | yes (NUT-04 for the lifetime cap) |
| Copper gate | `assessCopperRisk` | `src/farmbench/engine/livestock-nutrition.ts:648-675`; `consultation.ts:866-890` | live, but at a fixed 1 kg dose (NUT-03) |

## Design context read

Non-test Markdown under `lat.md/` plus root `README.md` and `CHANGELOG.md`, with emphasis on `information-programs.md#Professional consultations`, `livestock-systems.md#Nutrition and growth`, `livestock.md`, `livestock-systems.md#Disease and health`, `simulation.md`, `scheduler.md`, `finance.md`, `finance-night.md`, `community-welfare.md#Counterparty reputation`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md` and `tools.md`. Semantic `lat search` was unavailable; navigation used direct reads.
