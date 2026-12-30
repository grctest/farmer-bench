# Stage 9 — Profit, invariants and repeatability

Scope from section 3.9: reconcile a fixed-seed 365-day year for the forward contract through all cash flows, fees and final settlement, repeat a second year to prove position and standing persist, and report technical support and economics separately.

## Declared fixed configuration (not executed)

| Field | Value |
|---|---|
| Seed | `forward-audit-06` |
| Ruleset | `standard` |
| Opening scenario | `buildStartingState(catalog)` default opening state |
| Horizon | 365 days (year 0); year 1 traced by source only |
| Runtime probe | not performed (no operator authorization) |

## Technical support result

**Partially supported (source-verified).**

- Supported: single registry exposure, state-derived terms, unique id, phase-matched delivery, state-derived price/standing/grade, balanced ledger, receivables/NAV integration, deferred-pay payment posting, cross-year deadline wall, atomic rejections.
- Broken (Critical): `settleDueForwardContracts` produces invalid state after the force-majeure (FWD-05) and mixed/oversized moisture-rejection (FWD-06) paths; `assertStateInvariants` (called by `runTick`) throws `TypeError`.
- Dead (High): buyer non-payment default path and its reputation/blacklist consequences have no producer (FWD-07).
- Gaps: shared lot-settlement gate bypass (FWD-09), un-actionable appeal deadline (FWD-08), wrong deadline enabling tool (FWD-10), schema/alias drift (FWD-11/12), dead deferred-pay storage band (FWD-13), observation slice not populated (FWD-14), stale status hint (FWD-15).

## Economic result (source arithmetic, not runtime-probed)

Illustrative sizing: 10,000 bu corn forward, publish quotes priced from spot 500¢/bu at signing, neutral standing (50), US No. 1 grade.

| Flow | Computation | Cents | Note |
|---|---|---|---|
| Forward offer at signing | `round(500 × 1.045)` | 523 ¢/bu | `FORWARD_PREMIUM_BPS = 450` |
| Full delivery (10,000 bu) | `10,000 × 523` | +5,230,000 | credited `cash` via `sellSpotLot`; `crop_sales` credit; no fee |
| Basis lock fee | `10,000 × 1` (band midpoint 0–2) | −10,000 | charged at signing |
| Min-price signing fee | `min(26.5, 523 × 0.015) ≈ 7.845 ¢/bu` | −78,450 | per-unit fee capped by `MIN_PRICE_FEE_BPS = 150` |
| Min-price delivery | `10,000 × max(floor, deliverySpot)` | ≥5,230,000 | floor + spot upside |
| HTA lock fee | `10,000 × 3` (band midpoint 2–4) | −30,000 | via `price_hta` |
| Roll fee | `10,000 × 4` (band midpoint 3–5) | −40,000 | spread unrealised until settlement |
| Cancel fee | `10,000 × 13` (band midpoint 10–15) | −130,000 | buyback at `max(contract, spot+15)` |
| Seller shortfall (no grain), 10,000 bu | `10,000 × (500 + 15)` | −5,150,000 | `marketing` debit → cash / `accounts_payable` |
| Deferred-pay delivery | `10,000 × 523` debited to `receivables` | 0 cash now | collected at `paymentDay`; NAV carries receivable at par |
| Deferred-pay collection | `10,000 × 523` debit cash / credit receivables | +5,230,000 | `pending_payment → settled` |

Interpretation (source-derived, not a profitability claim for a seed):
- A delivered plain forward locks +4.5% over the signing spot and costs no fee, so it is economically sound for a producer who can deliver; the cost is upside foregone if spot rises above 523.
- A shortfall is expensive: buyback at `spot + 15¢` (≈ 3% over spot) plus loss of the sale.
- Min-price, basis, HTA, roll and cancel are all priced by published bands and cannot mint cash (cancel buyback floor).
- Deferred pay carries the same sale revenue but assumes a receivable; the buyer-default haircut (50%) and default reputation are not reachable today (FWD-07).

## Invariants

`src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs after every validated tick (`tick.ts#runTick`). `assertMarket` enforces:

- unique non-empty contract ids; positive finite quantity; positive integer price; valid delivery year/day/slot;
- deferred-pay terms present and ordered for `deferred_pay`, absent for everything else;
- excused statuses (`relieved`/`cancelled`) only with every settlement field zero;
- `open` with zero settlement fields;
- `pending_payment` only for deferred pay, `reconciledQuantity == quantity`, shortfall 0, `receivableCents > 0`;
- `settled` requires `reconciledQuantity == quantity`, shortfall 0, `settlementCents` non-null, receivable 0;
- `defaulted` requires `shortfallQuantity > 0` and `settlementCents` non-null;
- every non-open, non-excused contract satisfies `reconciledQuantity + shortfallQuantity == quantity`.

**Two source-verified paths violate this hub:**

1. **FWD-05** — relieved contract rewrapped as `settled` with zero delivered/shortfall (reconciled 0 ≠ quantity).
2. **FWD-06** — mixed wet/dry lots or wet lot larger than contract quantity make `reconciledQuantity` and/or `moistureRejectedQuantity` exceed `quantity`.

## Repeatability / persistence

- No year-scoped reset of `state.market.contracts`; every contract keeps `deliveryYearIndex/paymentYearIndex`, and id sequencing (`FWD-<year>-<day>-<seq>`) stays monotonic across years.
- Delivery and payment filters use year-then-day comparison, so a year-1 delivery or deferred payment settles in year 1 when the tick reaches that date.
- `namedDeadlines` computes `daysUntil` across year boundaries (`(dueYearIndex − yearIndex) × 365 + dueDay − day`), so a next-year obligation enters the wall once within the 60-day horizon.
- Standing/reputation records persist in `state.reputation` and `marketSalePaths.counterpartyStanding`, so a second-year contract prices off the standing moved by year one.
- Harness safety caveat: the two Critical invariant paths above would prevent a clean 365-day run if either is triggered.

## Gate result

**Partially functional (source-verified).** The loop is repeatable and NAV/ledger-clean on the normal path; technical support is broken on force-majeure and mixed-moisture settlement. Economic viability is plausible for delivered grain, not confirmed by a fixed-seed runtime probe.
