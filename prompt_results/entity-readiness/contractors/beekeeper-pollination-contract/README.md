# Beekeeper pollination contract - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-16-beekeeper-pollination-contract.md`
Evidence base: **source-only**; no runtime probe. Fixed setup for any future probe: seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days.

## Overall verdict

**Partially functional.**

- **Technical result: Partially functional.** The Willow Creek Apiary neighbour (0.6 km west, standing 50) is not bookable; `manage_bees` exposes `offers`/`accept_contract`/`inspect_contracts`/`cancel_contract`; offers are bloom-timed with `POLL-` ids; acceptance reserves living colonies, briefs them onto the field through apiary seams, posts a 25% booking deposit (received), and Night settles the remainder as income with bloom/forage/coverage/risk factors and moves beekeeper standing. Defects: the documented engine generator does not exist in `bees.ts`; the quoted per-hive fee is not the settled amount; a contract that delivers no colonies still keeps the 25% deposit as income; and a next-year contract reserves colonies for the rest of the current year.
- **Economic result: Not established.** No seeded run; the pollination income versus the lost on-farm honey/pollination contribution is not measured from source.

Runtime behaviour: **not re-probed.**

## Index

| Document | Section-3 stage |
|---|---|
| [stage-01-identity-discovery.md](stage-01-identity-discovery.md) | 1. Identity, service ID and discovery |
| [stage-02-what-it-does.md](stage-02-what-it-does.md) | 2. What it does versus what it records |
| [stage-03-best-time.md](stage-03-best-time.md) | 3. Best time to engage |
| [stage-04-worst-time.md](stage-04-worst-time.md) | 4. Worst time and window consequences |
| [stage-05-booking-capacity.md](stage-05-booking-capacity.md) | 5. Booking, lead time and capacity |
| [stage-06-pricing-reputation.md](stage-06-pricing-reputation.md) | 6. Pricing and reputation |
| [stage-07-service-quality.md](stage-07-service-quality.md) | 7. Service quality and gates |
| [stage-08-cancellation-failure.md](stage-08-cancellation-failure.md) | 8. Cancellation, penalties and failure modes |
| [stage-09-interactions.md](stage-09-interactions.md) | 9. Interaction with fields, herds, machines and staff |
| [stage-10-settlement-ledger-nav.md](stage-10-settlement-ledger-nav.md) | 10. Settlement, ledger and NAV |
| [stage-11-standing.md](stage-11-standing.md) | 11. Standing and reputation |
| [stage-12-profit-repeatability.md](stage-12-profit-repeatability.md) | 12. Profit and repeatability |
| [stage-13-invariants-durability.md](stage-13-invariants-durability.md) | 13. Invariants, guard paths and 365-day durability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with fixes and regression scenarios |
| [verification.md](verification.md) | What was and was not verified |

## Finding counts

Critical 0 · High 0 · Medium 4 · Low 3. See [findings-and-fixes.md](findings-and-fixes.md).

## Published terms checked against source

| Term | Prompt | Source | Match |
|---|---|---|---|
| Neighbour identity | Willow Creek Apiary, beekeeper, 0.6 km west, standing 50 | `catalog/data/community/neighbours.json:26-38` | yes |
| Booking surface | `manage_bees` offers/accept/inspect | `tools/livestock/registry-apiary-contracts.ts:212-581` | yes (+ `cancel_contract`) |
| Offer id format | `POLL-<year>-<field>-<start>-<end>` or `POLL-<year>-<start>-<end>` | `registry-apiary-contracts.ts:178-205` | yes |
| Per-hive fee | `max(1, round(7750 * bidFactor))`, bidFactor 0.9-1.1 | `registry-apiary-contracts.ts:158-166`; `calibrated-livestock.ts#calibratedPollinationFeeCentsPerHive` | formula yes (catalog 5,000 not used) |
| Capacity | living unreserved colonies, max 30 | `registry-apiary-contracts.ts:139-157`; `registry-livestock-bees.ts:285-289` | effectively yes (purchase cap) |
| Offer generator owner | `bees.ts#pollinationOffers` | module-private in the tool layer (`registry-apiary-contracts.ts:59`) | **no** (BEE-01) |
| Risk strings | crop in bloom / projected bloom / calendar / nectar / elapsed | `bees.ts:476-493` | yes, and they price settlement |

## Design context read

Non-test Markdown under `lat.md/` plus root `README.md` and `CHANGELOG.md`, with emphasis on `livestock.md`, `livestock-systems.md`, `spatial-realism.md`, `state-seams.md`, `crops.md`, `information-programs.md`, `providers.md`, `marketing-channels.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md` and `tool-plumbing.md`. Semantic `lat search` was unavailable; navigation used direct reads.
