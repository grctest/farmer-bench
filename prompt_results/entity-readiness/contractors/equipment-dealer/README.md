# Equipment dealer advice-and-sales counterparty - entity readiness audit (`equipment_dealer`)

Seed `farmbench-audit-equipment-dealer-01` · ruleset `realism_v1` (difficulty `standard`, observability `full`) · opening `buildStartingState` (default home-place farm) · horizon 365 days / 1,460 ticks. Source-only audit: no test, check chain, live provider or dispatcher probe was run, so runtime behavior is **not re-probed**.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional** - the dealer is one correctly-shaped advice source with a persisted recommendation that `buy_machine` consumes; purchasing, repair, auction, financing and delivery are wired with real postings and guards. The dealer quote is not the settlement authority, the used-machine NAV basis is path-dependent, and several dealer mechanics are partial or inconsistent.
- **Economic result: Not verifiable** - no run was authorized, and one seed could not establish profitability anyway. Source arithmetic is adverse: a used machine books at ~22% of new immediately after being bought at 52.5%, and dealer financing costs ~0.8-1.0M cents of first-year interest per 7M borrowed over a 1,095-day term. The dealer spread plus interest must be earned back by field use, which this audit cannot price.

No Critical finding: no money mint, state corruption or harness crash was identified in the inspected dealer operations. No money-minting path was found; the dealer's spreads are wide in the farm's disfavour rather than in its favour.

## Findings

**Critical 0 · High 1 · Medium 6 · Low 9** - full detail, exact fix and positive/negative regression scenarios in [findings-and-fixes.md](findings-and-fixes.md).

| ID | Severity | Summary |
|---|---|---|
| EQD-01 | Medium | `equipmentDealerQuote` is a parallel readout, not the purchase/repair/auction charge authority |
| EQD-02 | High | Machinery NAV basis is path-dependent: new units carry cost, used units carry the appraisal mark (a used purchase loses ~58% immediately) |
| EQD-03 | Medium | Dealer financing has two caps ($200k via `buy_machine`, $1M via `request_credit`) and all term loans consume the equipment cap |
| EQD-04 | Medium | Quoted dealer-financing rate differs from the persisted loan rate when lender standing is not neutral |
| EQD-05 | Medium | Calibration kit is redundant at purchase (capability alone stamps calibration) and charged without stamping through `configure_machine` |
| EQD-06 | Medium | `cancel_machine_order` reverses the original principal, not the remaining loan balance; after a partial repayment it fails with an invariant rejection |
| EQD-07 | Medium | Dealer recommendation has no farm-context input and no economic effect on the purchase |
| EQD-08 | Low | Equipment-topic observation value is grounded on an unrelated catalog machine and labelled non-decision-usable while consumed |
| EQD-09 | Low | Recommendation quality double-counts the source's accuracy/bias |
| EQD-10 | Low | Free sources report `coveredBySubscription`/`subscriptionWaiver` with no subscription |
| EQD-11 | Low | The `buy_machine` idempotency replay branch is unreachable in normal play |
| EQD-12 | Low | One-unit-per-catalog-model fleet cap is undisclosed |
| EQD-13 | Low | Failed-sale auction fee posts to `contractor_expense` instead of a marketing/equipment expense |
| EQD-14 | Low | Undelivered machines are accepted by repair, calibration, sale and auction |
| EQD-15 | Low | The dealer has no counterparty identity; standing neutrality holds by omission |
| EQD-16 | Low | `lat.md/tool-catalog.md` describes the opposite auction/relist fee authority from the code |

## Stage documents (section 3 of the prompt)

| # | Stage | Document | Result |
|---|---|---|---|
| 1 | Identity, service ID and discovery | [01-identity-service-discovery.md](01-identity-service-discovery.md) | Pass (source-verified) |
| 2 | What it actually does versus what it only records | [02-actual-effects-vs-records.md](02-actual-effects-vs-records.md) | Partially functional |
| 3 | Best time to engage | [03-best-time-to-engage.md](03-best-time-to-engage.md) | Pass (source-verified) |
| 4 | Worst time to engage and lead-time consequences | [04-worst-time-and-lead-time-consequences.md](04-worst-time-and-lead-time-consequences.md) | Pass (source-verified) |
| 5 | Booking, lead time and capacity | [05-booking-lead-time-capacity.md](05-booking-lead-time-capacity.md) | Partial |
| 6 | Pricing and reputation | [06-pricing-and-reputation.md](06-pricing-and-reputation.md) | Partial |
| 7 | Service quality and gates | [07-service-quality-and-gates.md](07-service-quality-and-gates.md) | Partial |
| 8 | Cancellation, penalties and failure modes | [08-cancellation-penalties-failure-modes.md](08-cancellation-penalties-failure-modes.md) | Partial |
| 9 | Interaction with fields, herds, machines and staff | [09-interactions-fields-herds-machines-staff.md](09-interactions-fields-herds-machines-staff.md) | Pass with caveats |
| 10 | Settlement, ledger and NAV | [10-settlement-ledger-nav.md](10-settlement-ledger-nav.md) | Partial |
| 11 | Standing and reputation | [11-standing-and-reputation.md](11-standing-and-reputation.md) | Standing-neutral, flagged |
| 12 | Profit and repeatability | [12-profit-and-repeatability.md](12-profit-and-repeatability.md) | Repeatable: source-verified; economical: not verifiable |
| 13 | Invariants, guard paths and 365-day durability | [13-invariants-guards-durability.md](13-invariants-guards-durability.md) | Source-verified durable; 365-day run not verified |

Method, fixed parameters, premise corrections and the symbol-resolution table: [verification.md](verification.md).

## Evidence legend

- **source-verified** - read from the current source tree.
- **committed-artifact** - a committed test or reference artifact pins it; read, never run.
- **runtime-probed** - none in this audit.
- **historical** - an earlier report; not proof of current status.

## What was not done

`bun test`, the check chain, a live model provider and a fixed-seed dispatcher probe were not run. Runtime delivery, auction settlement, interest accrual and the 365-day terminal state are reasoned from source only.
