# 04 — Timeliness

Question: do `advisedLagDays` and `advisedVisitCostCents` reflect a real, paid-for reduction in lag and visit cost?

## Contract

`lat.md/information-programs.md#Sensors and subscriptions` says
`[[src/farmbench/engine/info-subscriptions.ts#advisedLagDays]]` plus
`[[src/farmbench/engine/info-subscriptions.ts#advisedVisitCostCents]]` charge
for timeliness; `advisedVisitCostCents` waives a covered source's fee and
`advisedLagDays` takes the largest covered lag reduction. Both are scoped to
subscriptions whose `coveredSourceIds` include the source.

## Live caller chain

- `advisedLagDays` — `info-advice.ts:571` (the `get_advice` request path) →
  `makePendingAdviceRequest` (`market-advice.ts:346`) computes
  `dueAt = addInfoDays(current, lagDays)` (`market-advice.ts:361`) →
  `advanceAdviceNight` (`finance-system.ts:183` → `market-advice.ts:394`)
  resolves requests whose `dueAt <= current`. It is also reported per read in
  `observe.ts:5789`.
- `advisedVisitCostCents` — `info-advice.ts:478` (the cash gate and ledger
  posting amount), `info-advice.ts:404` (the `sources[].coveredBySubscription`
  flag), and `observe.ts:5795` (the retained-read display).

## Runtime probe (seed 1)

`probes/probe-subscription-loop.seed1.out`:

| Case | `lagDays` | `dueAt` | delivered after one night | `costCents` |
|---|---|---|---|---|
| `market_analyst` price, no subscription | `1` | day 2 | no | `50,000` |
| same, with `market_news` | `0` | day 1 | yes, signal `476.92 ± 116.25` | `0` (`subscriptionWaiver: true`) |

The `dueAt` difference is honored by the night sweep: the subscribed signal is
persisted on day 1, the unsubscribed one waits for day 2 (the second-day
snapshot in `adviceWithoutSubscription.chosenDeliveredSignal` shows
`observedAt: day 2`).

`crop_consultant` yield visit (`probes/probe-subscription-loop.seed1.out` →
`costSettlement`): uncovered `costCents: 15000`, `subscriptionWaiver: false`;
with `agronomy_service` `costCents: 0`, `subscriptionWaiver: true`,
`publishedCostCents: 15000`.

Catalog truth (source):

| Offer | Cost | Covered sources | `lagReductionDays` | Source lag |
|---|---|---|---|---|
| `market_news` | 24,000c | `market_analyst` | 1 | 1 |
| `weather_premium` | 18,000c | `paid_weather_service` | 0 | 0 |
| `agronomy_service` | 42,000c | `crop_consultant` | 1 | 1 |
| `advisory_desk` | 60,000c | `farm_lender`, `equipment_dealer` | 0 | 2 / 0 |

## What works and what is missing

Works: for the two offers that declare a lag reduction, the reduction is real,
delivered on the correct night, and is correctly withheld from uncovered
sources (the existing test at
`tests/unit/entity-readiness/contractors-paid-weather-service.test.ts:322–333`
asserts `agronomy_service` reduces `crop_consultant` lag and `weather_premium`
does not reduce `market_analyst` lag).

Missing / bounded:

- **F-07 (Low)** — Timeliness is offered by only 2 of the 4 subscriptions.
  `advisory_desk` covers `farm_lender` (source lag 2) with
  `lagReductionDays: 0`, so the paid "timeliness" claim is partial.
- **F-05 (Medium)** — `advisory_desk` also charges 60,000c to waive fees on two
  sources that are already `0c` per visit, so its fee-waiver benefit is nil.
- `weather_premium` has `lagReductionDays: 0` because the weather source lag is
  already 0; its timeliness promise is not applicable, and its advice path is
  blocked by F-01.

## Verdict

**Works for covered sources, with catalog gaps.** The lag and fee machinery is
live and produces an observable, paid-for difference. It does not apply to two
of the four offers and the `advisory_desk` fee waiver is vacuous.

## Evidence class

- `doc-verified` — `lat.md/information-programs.md#Sensors and subscriptions`.
- `source-verified` — `info-subscriptions.ts#advisedLagDays`,
  `#advisedVisitCostCents`, `src/farmbench/engine/market-advice.ts:346–375`,
  `finance-system.ts:183`, `info-advice.ts:478,571`.
- `runtime-probed` — `probes/probe-subscription-loop.seed1.ts`,
  `probes/probe-subscription-variants.seed1.ts` (seed 1).

