# 06 — Cost settlement

Question: is the visit cost a real cash debit and not merely displayed?

## Contract

`lat.md/information-programs.md#Sensors and subscriptions` says
`[[src/farmbench/engine/info-subscriptions.ts#advisedVisitCostCents]]` waives a
covered source's fee; the subscription itself is prepaid cash plus setup time.
`lat.md/finance.md` documents the balanced double-entry ledger.

## What the source does

- In `get_advice` (`src/farmbench/tools/registry/info-advice.ts`):
  - `visitCostCents = advisedVisitCostCents(source.id, source.costCents, info.subscriptionRecords, current)` (`info-advice.ts:478`).
  - If `visitCostCents > 0` and cash is short, returns `INSUFFICIENT_FUNDS`
    with `enablingTool: 'borrow_operating_line'` (`info-advice.ts:522`).
  - If `visitCostCents > 0`, posts a balanced ledger entry:
    `professional_fees` debit / `cash` credit (`info-advice.ts:681–698`) and
    then refreshes `finance.cashCents = accountBalanceCents(ledger, 'cash')`.
  - A zero-cost read is not blocked by negative cash.
- `subscribe` (`info-economy.ts:631–661`) calls `payCash(state, offer.costCents,
  'Information subscription: <id>')` and `addOwnerHours(..., setupOwnerHours)`.

## Runtime probe (seed 1)

`probes/probe-subscription-loop.seed1.out`:

- `subscribe market_news`: cash `10,000,000 → 9,976,000`
  (`cashDeltaCents: -24000`), NAV `-24,000`.
- Uncovered `crop_consultant` yield visit: `costCents: 15000`,
  `subscriptionWaiver: false`, cash delta `-15000`, and the ledger contains
  the posting `memo: 'Advice visit: crop_consultant'` with
  `professional_fees` debit `15000` / `cash` credit `15000`.
- Covered `crop_consultant` visit after `agronomy_service`: `costCents: 0`,
  `publishedCostCents: 15000`, `subscriptionWaiver: true`, cash delta `0`.

`probes/probe-subscription-variants.seed1.out`:

- `weather_premium` purchase `18,000c`; the `paid_weather_service` visit cannot
  be priced at all because the weather advice call is rejected (F-01).
- `advisory_desk` covers `farm_lender` and `equipment_dealer`, both
  `costCents: 0` without any subscription, so the waiver saves nothing (F-05).

## Pricing observations (not defects)

The fee waiver only pays back with repeated visits:

| Offer | Cost | Waived fee | Break-even visits |
|---|---|---|---|
| `market_news` | 24,000c | `market_analyst` 50,000c | 1 |
| `agronomy_service` | 42,000c | `crop_consultant` 15,000c | 3 |
| `weather_premium` | 18,000c | `paid_weather_service` 2,000c | 9 (and blocked by F-01) |
| `advisory_desk` | 60,000c | `farm_lender` 0c, `equipment_dealer` 0c | never (F-05) |

## Verdict

**Works.** Visit fees are a real ledger cash debit settled through
`professional_fees`/`cash`, and the subscription waiver is state-derived and
observable (`cashDeltaCents: -15000 → 0`). The defects are the vacuous
`advisory_desk` waiver (F-05) and the unreachable weather advice path (F-01).

## Evidence class

- `doc-verified` — `lat.md/information-programs.md#Sensors and subscriptions`.
- `source-verified` — `info-advice.ts:478,522,681–698`,
  `info-economy.ts:631–661`, `info-subscriptions.ts#advisedVisitCostCents`.
- `runtime-probed` — `probes/probe-subscription-loop.seed1.ts`,
  `probes/probe-subscription-variants.seed1.ts` (seed 1).

