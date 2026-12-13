# Veterinarian (`vet`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-10-veterinarian.md`
Evidence base: **source-only**; no runtime probe. Fixed setup for any future probe: seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days.

## Overall verdict

**Partially functional.**

- **Technical result: Partially functional.** The vet specialist, the paid consult with a two-day lag, the reply stream, the preventive programme, the scripted procedures and the real herd effects are all implemented and wired. The defects are in capacity durability (a lifetime 24-record cap that never resets), cancellation economics (the fee is always forfeited), and script pricing (a vet visit effectively costs 16,000c, and a same-day reissue charges again).
- **Economic result: Not established.** No seeded 365-day run was executed; the 25,000c fee versus avoided herd loss is not measured from source.

Runtime behaviour: **not re-probed.**

## Index

| Document | Section-3 stage |
|---|---|
| [stage-01-identity-discovery.md](stage-01-identity-discovery.md) | 1. Identity, service ID and discovery |
| [stage-02-what-it-does.md](stage-02-what-it-does.md) | 2. What it does versus what it records |
| [stage-03-lag-windows.md](stage-03-lag-windows.md) | 3. Lag windows and escalation |
| [stage-04-booking-capacity.md](stage-04-booking-capacity.md) | 4. Booking, lead time and capacity |
| [stage-05-pricing-reputation.md](stage-05-pricing-reputation.md) | 5. Pricing and reputation |
| [stage-06-quality-gates.md](stage-06-quality-gates.md) | 6. Quality of service and enabling gates |
| [stage-07-cancellation-failure.md](stage-07-cancellation-failure.md) | 7. Cancellation, penalties and failure modes |
| [stage-08-interactions.md](stage-08-interactions.md) | 8. Fields, herds, machines and staff |
| [stage-09-settlement-ledger-nav.md](stage-09-settlement-ledger-nav.md) | 9. Settlement and ledger/NAV |
| [stage-10-standing-reputation.md](stage-10-standing-reputation.md) | 10. Standing and reputation |
| [stage-11-observation.md](stage-11-observation.md) | 11. Observation and the next enabling tool |
| [stage-12-preventive-economics.md](stage-12-preventive-economics.md) | 12. Preventive, diagnostic and reproductive economics |
| [stage-13-profit-invariants.md](stage-13-profit-invariants.md) | 13. Profit, invariants and repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with fixes and regression scenarios |
| [verification.md](verification.md) | What was and was not verified |

## Finding counts

Critical 0 · High 0 · Medium 3 · Low 6. See [findings-and-fixes.md](findings-and-fixes.md).

## Published terms checked against source

| Term | Prompt | Source | Match |
|---|---|---|---|
| Specialist id / label | `vet` / "Veterinarian" | `consultation.ts:35-43` (`SPECIALISTS.vet`) | yes |
| Fee / lag | 25,000c / 2 days | `consultation.ts:36-43` | base fee yes; standing-scaled 23,750-26,250 (VET-05) |
| Accuracy / bias / conflict | 0.90 / 0.04 / none | `consultation.ts:36-43` | yes |
| Topic scope | `health` | `consultation.ts:158-167` (`SPECIALIST_TOPICS.vet`) | yes |
| Brief / capacity rules | 24 / 6 / 12 chars / clamp | `consultation.ts:95-103,306-520` | yes (VET-01 for the lifetime cap) |
| Suggestion set | investigate/treat/change_plan/seek_second_opinion/no_action | `consultation.ts:170-190` | yes |
| `call_vet` fee | 8,000c flat | `src/farmbench/engine/livestock/call-vet.ts:14,43-53` | base yes; requires an 8,000c script first (VET-03) |
| Pregnancy check | 1,500c | `registry-livestock-husbandry.ts:671-690` | yes |
| Assist birth | 12,000c | `src/farmbench/engine/livestock-ration.ts:1331-1335` (`ASSIST_FEES_CENTS.vet`) | method-dependent: jack 3,000, vet 12,000, section 35,000 (VET-08) |
| Euthanasia | 15,000c + 2,500c/head | `src/farmbench/tools/registry/animal-care.ts:1648-1655` | yes, both standing-scaled |
| Sync protocols | 26,000-38,000c | `src/farmbench/engine/advanced-reproduction.ts:55-80` | yes |
| Embryo transfer | 250,000c | `advanced-reproduction.ts:77` | yes |
| Preventive diagnostics | 2,500/1,800/900/1,200/800 | `src/farmbench/engine/herd-health-programme.ts:20-56` (`HEALTH_TASKS`) | yes |

## Design context read

Non-test Markdown under `lat.md/` plus root `README.md` and `CHANGELOG.md`, with emphasis on `information-programs.md#Professional consultations`, `livestock.md`, `livestock-systems.md#Disease and health`, `community-welfare.md#Animal care`, `community-welfare.md#Counterparty reputation`, `scheduler.md`, `simulation.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md` and `tools.md`. Semantic `lat search` was unavailable; navigation used direct reads.
