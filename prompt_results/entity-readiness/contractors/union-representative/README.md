# Union representative (`union_rep`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-15-union-representative.md`
Evidence base: **source-only**; no runtime probe. Fixed setup for any future probe: seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days.

## Overall verdict

**Partially functional.**

- **Technical result: Partially functional.** The specialist exists (5,000c, 1-day lag, 0.80/0.06, labour topic), the fee posts once, the Night reply resolves on `consult.reliability`, the latest labour advice gates `pay_payroll`, cancellation refunds, and both `manage_consultation` and `consult_union_rep` book it. Defects: the advice never changes a wage or condition term (it only blocks payroll), a `seek_second_opinion` reply cannot be resolved, the global consult cap is lifetime, and the rep is standing-neutral.
- **Economic result: Not established.** No seeded run; the 5,000c fee versus improved wage/condition outcomes is not measured from source.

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

Critical 0 · High 0 · Medium 3 · Low 4. See [findings-and-fixes.md](findings-and-fixes.md).

## Published terms checked against source

| Term | Prompt | Source | Match |
|---|---|---|---|
| Specialist id / label | `union_rep` / "Union representative" | `consultation.ts:77-84` | yes |
| Fee / lag | 5,000c / 1 day (fastest) | `consultation.ts:77-84` | yes (exact catalog fee) |
| Accuracy / bias | 0.80 / 0.06 | `consultation.ts:77-84` | yes |
| Topic | `labour` | `consultation.ts:158-167` | yes |
| Conflict posture | none stated | `conflict: false` | yes |
| Direct tool | `consult_union_rep` | `tools/registry/consultation.ts:324-340` | yes |
| Brief / caps | 12 chars / 24 / 6 | `consultation.ts:95-103,306-398` | yes (UN-01 for the lifetime cap) |
| Payroll gate | `unionRepLabourBlock` | `consultation.ts:1222-1247`; `labor-payroll.ts:51` | yes |

## Design context read

Non-test Markdown under `lat.md/` plus root `README.md` and `CHANGELOG.md`, with emphasis on `providers.md`, `information-programs.md`, `community-welfare.md#Counterparty reputation`, `finance.md`, `finance-night.md`, `scheduler.md`, `season-workflows.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md` and `tool-plumbing.md`. Semantic `lat search` was unavailable; navigation used direct reads.
