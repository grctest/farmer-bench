# Lawyer specialist entity audit (`lawyer`)

**Audit frame (fixed for this report):** seed `farmbench-lawyer-audit-2026` · ruleset `standard` (default difficulty / default run mode) · opening scenario: shipped default home-place farm from `buildStartingState(loadCatalogBundle())` (closest named 365-day scenario in `SCENARIOS` is `farm-year-1y`) · horizon 365 days / 1,460 ticks.

Source-only audit of the `lawyer` paid specialist in FarmBench, executing section 3 of `prompts/plan-prompt/contractors-14-lawyer.md` stage by stage. **No runtime probe was authorized or performed.** No test, no check chain and no live model provider was run. No source, test, catalog, configuration or `lat.md/` file was modified.

## Verdict

**Overall: Partially functional.**

| Dimension | Result |
|---|---|
| Technical support | **Partially functional** — identity, booking, the 6-day lag, the Night reply, the ledger debit and persistence are implemented; but the contract verdict is not bound to any contract, is bypassed by the main sale and contract outlets, its advertised recovery path cannot clear it, and the `request_consultation` alias is rejected at the dispatcher boundary. |
| Economic | **Not viable** — the 30,000¢ fee is a certain NAV cost; a `clear`/`downgraded` verdict changes nothing, while a `blocked` verdict can only close sales. No positive-EV engagement exists in the modelled season. |

Finding counts: **Critical 0 · High 4 · Medium 5 · Low 8** (total 17). Details: [findings-and-fixes.md](findings-and-fixes.md).

## Section-3 stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Identity, service ID and discovery | [01-identity-service-discovery.md](01-identity-service-discovery.md) | Pass |
| 2 | What it actually does vs what it only records | [02-what-it-does-vs-records.md](02-what-it-does-vs-records.md) | Partial |
| 3 | Best time to engage | [03-best-time-to-engage.md](03-best-time-to-engage.md) | Partial |
| 4 | Worst time to engage and lag consequences | [04-worst-time-lag-consequences.md](04-worst-time-lag-consequences.md) | Partial |
| 5 | Booking, lead time and capacity | [05-booking-lead-time-capacity.md](05-booking-lead-time-capacity.md) | Pass |
| 6 | Pricing and reputation | [06-pricing-reputation.md](06-pricing-reputation.md) | Pass |
| 7 | Service quality and gates | [07-service-quality-gates.md](07-service-quality-gates.md) | Partial |
| 8 | Cancellation, penalties and failure modes | [08-cancellation-penalties-failure-modes.md](08-cancellation-penalties-failure-modes.md) | Partial |
| 9 | Interaction with fields, herds, machines and staff | [09-interaction-fields-herds-machines-staff.md](09-interaction-fields-herds-machines-staff.md) | Pass |
| 10 | Settlement, ledger and NAV | [10-settlement-ledger-nav.md](10-settlement-ledger-nav.md) | Pass |
| 11 | Standing and reputation | [11-standing-reputation.md](11-standing-reputation.md) | Pass (structurally neutral) |
| 12 | Profit and repeatability | [12-profit-repeatability.md](12-profit-repeatability.md) | Technical pass / economic fail |
| 13 | Invariants, guard paths and 365-day durability | [13-invariants-guards-durability.md](13-invariants-guards-durability.md) | Not verifiable without runtime |

Cross-cutting documents: [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md).

## Method and evidence classes

Every material claim is labelled:

- **source-verified** — read directly from the current source in this tree (exact file:line cited).
- **committed-artifact** — a document, schema or test shipped in the tree (for example `tests/unit/entity-readiness/contractors-lawyer.test.ts`); evidence of intent, not proof of current runtime behaviour. No test was executed.
- **runtime-probed** — none in this report. No dispatcher, engine tick, test or provider was run.
- **historical** — carried from the prior report or the post-remediation notes in the task prompt; not used to establish current status.

Source-derived arithmetic is used only to prove bounds and impossibilities (for example the brief-length thresholds in [03-best-time-to-engage.md](03-best-time-to-engage.md)); it cannot prove that a dispatcher path succeeds.

## Scope

In scope: the `lawyer` entry in the paid-specialist consultation system, its tool surface, its fee/lag/reply lifecycle, the contract-review verdict and every gate that consumes or could consume it (sale outlets, marketing contracts, negotiation, lien release, standing, ledger, NAV, scoring, invariants). Out of scope: other specialists except where they share a mechanism, general lender credit mechanics, and farm operations that a lawyer engagement does not touch.

## Prior-report continuity

The previous contents of this folder were a thin, earlier-generation report (`LAW-A1`, `LAW-A2`). The task's post-remediation notes state that `LAW-05` (state-derived contract verdict consumed at markets/market-channels) and `S-02` (cancel reverses booking standing) are resolved and are not re-reported; **LAW-06** (residual un-gated outlets and silent forfeiture on cancellation) remains open and is re-established from current source here. New findings use `LAW-08`…`LAW-23` so no historical ID is reused with a different meaning. See [verification.md](verification.md).
