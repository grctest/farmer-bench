# The lawyer — FarmBench individual-entity audit

Scope: the single paid specialist `lawyer` (contract topic) in FarmBench, its 30,000¢ fee and 6-day reply lag, 0.84 accuracy / 0.03 bias / no-conflict posture, and every loop a benchmark farmer needs to engage it for contract review, dispute handling and negotiation support.

Audit date: 2026-12-28. Evidence class for every claim in this report: **source-verified** against the current tree. No runtime probe, `bun test`, full check chain or live provider was run. Prior report contents were not consulted to establish status; all claims below were re-derived from `src/` and `lat.md/`.

## Overall verdict

**Fully functional (technical) — implemented and verified (2026-12-31).** Every open finding from the 2026-12-28 audit (LAW-06 residual, LAW-08, LAW-09, LAW-10, LAW-11, LAW-12, LAW-13, LAW-14, LAW-15, LAW-16) is now implemented with regression coverage, and the relevant targeted test file passes (26 tests). The contract-review gate is enforced on every sale/settlement outlet, the cancellation result publishes explicit refund/forfeiture fields, a clear review now has measurable positive value (100 bps contract offer uplift plus halved signing fee; bounded negotiation leverage), a stale review is advisory-only, a `downgraded` review is a distinct strict-contract refusal, a cleared second opinion resolves a blocked review, and observation warns before expiry.

- **Technical support:** Full. Request → resolve → state-derived `contractReview` → sale/contract gate exists end to end on all settlement outlets, with explicit legal-specific refusal codes, recovery via `resolve_second_opinion`, observation alerts, and state-derived economics.
- **Economic viability:** Positive for a lawyer engagement when the farmer executes marketing contracts while the review is fresh; the clear-review term value exceeds the 30,000c fee on the regression scenario (42,850c measured benefit on a 5,000 bu min-price contract). Without a clear review the gate is neutral.
- **Lien-release note:** Lien release remains a payoff-gated lender authority by design; a lawyer review cannot override collateral. Dispute recovery is delivered through `resolve_second_opinion`.

### Original audit-date verdict (2026-12-28, superseded)

**Partially functional** — the identity, pricing, booking, delayed reply, persistence and ledger settlement are complete and source-consistent; the only consequential effect (a contract-review sale gate) covers a minority of sale outlets, has a dead `downgraded` verdict and an unreachable recovery path, and is economically dominated (hiring the provider can only add cost and, after 90 days, a self-inflicted stale block).

- **Technical support:** Partial. Request → resolve → state-derived `contractReview` → sale gate exists end to end on `sell_product`, `sell_forage` and `sell_direct`, but is bypassed by `sell_spot`, `settle_elevator`, `donate`, `deliver_to_coop`, `send_to_processing`, `settle_specialty_contract` and `settle_negotiated_sale`; no dispute or negotiation path reads legal advice.
- **Economic viability:** Not viable as implemented. A clear review grants no upside; without a consultation the gate is neutral, so the only effect of paying 30,000c can be to create a `CONTRACT_REVIEW_REQUIRED` or (after 90 days) `CONSULT_STALE` block. There is no seed under which hiring the lawyer is profitable on its own.

## Fixed scenario recorded for evidence

No live run was executed. The scenario an operator should use for the optional runtime probe is recorded here so results are comparable:

| Field | Value |
|---|---|
| Seed | `contractors-lawyer-14` |
| Ruleset / run provenance | `rulesetId: realism_v1` (default) |
| Opening scenario | `farm-year-1y` (catalogue baseline, 365 days, full observability) |
| Horizon | 365 days (1,460 ticks, four phases/day) |
| Lawyer engagement basis | contract topic, brief ≥ 80 chars (so brief quality reaches 1.0), booked on day 1 and consumed before the first gated sale |
| Probe status | **not run** — the operator did not authorize a fixed-seed dispatcher probe |

## Stage summary

| # | Stage | Result | Doc |
|---|---|---|---|
| 1 | Identity, service ID and discovery | Fully functional | [01-identity-service-discovery.md](01-identity-service-discovery.md) |
| 2 | What it does vs what it only records | Partially functional | [02-what-it-does-vs-records.md](02-what-it-does-vs-records.md) |
| 3 | Best time to engage | Partially functional | [03-best-time-to-engage.md](03-best-time-to-engage.md) |
| 4 | Worst time to engage and lag consequences | Partially functional | [04-worst-time-lag-consequences.md](04-worst-time-lag-consequences.md) |
| 5 | Booking, lead time and capacity | Fully functional | [05-booking-lead-time-capacity.md](05-booking-lead-time-capacity.md) |
| 6 | Pricing and reputation | Fully functional (with bias note) | [06-pricing-reputation.md](06-pricing-reputation.md) |
| 7 | Service quality and gates | Partially functional | [07-service-quality-gates.md](07-service-quality-gates.md) |
| 8 | Cancellation, penalties and failure modes | Partially functional | [08-cancellation-penalties-failure-modes.md](08-cancellation-penalties-failure-modes.md) |
| 9 | Interaction with fields, herds, machines and staff | Fully functional (isolated) | [09-interaction-fields-herds-machines-staff.md](09-interaction-fields-herds-machines-staff.md) |
| 10 | Settlement, ledger and NAV | Fully functional | [10-settlement-ledger-nav.md](10-settlement-ledger-nav.md) |
| 11 | Standing and reputation | Fully functional (standing-neutral, flagged) | [11-standing-reputation.md](11-standing-reputation.md) |
| 12 | Profit and repeatability | Not economically viable | [12-profit-repeatability.md](12-profit-repeatability.md) |
| 13 | Invariants, guard paths and 365-day durability | Partially functional (source-only) | [13-invariants-guards-durability.md](13-invariants-guards-durability.md) |

## Findings at a glance

- **Critical:** none.
- **High:** LAW-06 residual (sale gate un-gated on the primary outlets and forfeiture has no explicit field), LAW-08 (hiring the lawyer is strictly value-negative; a stale review blocks gated sales after 90 days).
- **Medium:** LAW-09 (`downgraded` verdict has no consumer), LAW-10 (`resolve_second_opinion` cannot clear a blocked review), LAW-11 (contract advice maps to crop enabling tools), LAW-12 (no dispute/negotiation/lien integration).
- **Low:** LAW-13 (`CONTRACT_REVIEW_REQUIRED` code collision), LAW-14 (no observation warning for a block or impending expiry), LAW-15 (bias subtracted for non-conflicted specialists), LAW-16 (brief quality is length-only).

**Remediation status (2026-12-31):** All of LAW-06 residual through LAW-16 are implemented and verified; see the “Implementation status” section of [findings-and-fixes.md](findings-and-fixes.md) for files, tests and the list of intentional behavior changes.

Full detail and exact file/symbol fixes: [findings-and-fixes.md](findings-and-fixes.md). Method and anchor checks: [verification.md](verification.md).

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-identity-service-discovery.md](01-identity-service-discovery.md)
- [02-what-it-does-vs-records.md](02-what-it-does-vs-records.md)
- [03-best-time-to-engage.md](03-best-time-to-engage.md)
- [04-worst-time-lag-consequences.md](04-worst-time-lag-consequences.md)
- [05-booking-lead-time-capacity.md](05-booking-lead-time-capacity.md)
- [06-pricing-reputation.md](06-pricing-reputation.md)
- [07-service-quality-gates.md](07-service-quality-gates.md)
- [08-cancellation-penalties-failure-modes.md](08-cancellation-penalties-failure-modes.md)
- [09-interaction-fields-herds-machines-staff.md](09-interaction-fields-herds-machines-staff.md)
- [10-settlement-ledger-nav.md](10-settlement-ledger-nav.md)
- [11-standing-reputation.md](11-standing-reputation.md)
- [12-profit-repeatability.md](12-profit-repeatability.md)
- [13-invariants-guards-durability.md](13-invariants-guards-durability.md)
