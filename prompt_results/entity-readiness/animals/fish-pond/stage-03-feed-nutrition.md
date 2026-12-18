# Stage 3 - Feed and nutrition: best and worst practice

## Verdict

**Partial.** Feed cost (100c/fingerling) is charged exactly once at stocking and reconciles with the ledger; ration choices do reach Night growth and health. But the ration has **no cost differential** (FP-27), so "overfeed and foul the water" is strictly dominated and "underfeed and stunt growth" saves nothing; there is no feed inventory or per-ration feed purchase; and the care feed charge is a second, unrelated feed-account debit.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `stock_fish_pond` (fingerlings), `manage_fish_pond` (`ration: plan|under|over`) | source-verified | pass |
| Reachable | Ration is set by a care visit; care needs a stocked pond and an available hired worker | source-verified | partial |
| Executed | `stockFishPond` charges `fingerlings*(200+100)`; `careForFishPond` sets `ration`; `advanceAquacultureNight` reads it | source-verified | pass |
| Effective | `growthDays += health>=50 ? (under ? 0.5 : 1) : 0`; `over` adds `-3` health and `+0.2` resource stress; `under` halves growth | source-verified | partial |
| Observable | Ration is published in `fishPondStatus.ration`; growth days and days remaining too | source-verified | pass |
| Settled / durable | Ration persists on the pond; stocking cost posts to the `livestock` asset and cash; care posts 500c to `feed` and cash | source-verified | partial |
| Best practice | `plan` ration + regular care: full growth, health maintained | source-verified | pass |
| Worst practice | `over`: same growth as `plan` but lower health and higher stress; `under`: half growth for the same feed cost | source-verified | partial (no cost trade-off) |

## Trace

| Trace element | Value |
|---|---|
| Public tool / schema | `stock_fish_pond` (tool-specific keys `action`, `fingerlings`, `pondId`); `manage_fish_pond` (`action`, `pondId`, `ration`; `points` is read by the handler but not admitted by the schema, FP-33). |
| Registration / availability | `cropAnimalExpansionToolEntries`, orders 150 and 152.6, `phase: 'M/A/E'`, no state predicate. |
| Handler | Registry invoke -> `stockFishPond`, `careForFishPond`, `advanceAquacultureNight`. |
| Engine mutation | Stocking (`animal-enterprises.ts:1202-1284`) writes `fingerlings`, stocking date, `growthDays: 0`, health/survival 100, ration `plan`; care (`1452-1531`) writes `healthPct +10`, last-care stamp and `ration`; Night (`923-933`) advances `growthDays` and stamps maturity. |
| Scheduler / Night caller | `advanceAquacultureNight` via the `aquaculture` system (`systems.ts:116-126`). |
| Persisted state / invariants | `FishPondState.growthDays`, `ration`, `healthPct`; `growthDays` bounded `0..FISH_GROWTH_DAYS` by `invariants-extra.ts:247-250`; `ration` is not validated by the invariant. |
| Observation / alert | `fishPondStatus.ration`, `growthDays`, `daysRemaining`, `harvestReady`; `POND_HARVEST_READY`, `POND_HEALTH_ALERT`, `POND_CARE_DUE` notices (`animal-enterprises.ts:1068-1078`). |
| Ledger / NAV | Stocking: `livestock` debit / `cash` credit `fingerlings*300` (`1233-1245`). Care: `feed` debit / `cash` credit 500 (`1489-1493`). No harvest-side relief of the `livestock` asset (FP-32). |
| Exact source symbols | `FINGERLING_COST_CENTS`, `FISH_FEED_CENTS_PER_FINGERLING`, `FISH_GROWTH_DAYS`, `FISH_LB_PER_FINGERLING`, `stockFishPond`, `careForFishPond`, `advanceAquacultureNight`. |
| Evidence class | source-verified |

## Weight and cost arithmetic

- Harvest weight is `round(surviving * 1.5 * min(1, growthDays/120))` (`animal-enterprises.ts:1332-1337`). At `growthDays = 120` each survivor is 1.5 lb; at day 60 it is 0.75 lb.
- A 120-night grow-out needs 120 Night ticks with health >= 50 at each tick. `under` ration doubles that to 240 ticks, which cannot fit inside the 270-day season and forces carry-over.
- Feed cash: 100c/fingerling once. For a 35-acre pond at the 500/acre cap: 17,500 x 100 = 1,750,000c ($17,500), bundled with 3,500,000c of fingerlings into one 5,250,000c stocking debit.
- Ration cost delta: `over` and `under` each cost exactly the same as `plan`; `over` is dominated on health and stress, `under` on growth. There is no "overfeed costs more, fouls water" trade-off.

## Findings

- **FP-27 (Medium)** - the ration is free to change and `plan` strictly dominates: `over` never raises growth (the growth branch is `under ? 0.5 : 1`) but lowers health and raises stress; `under` halves growth without saving feed. Fix: in `advanceAquacultureNight`/`careForFishPond` price feed per ration (over costs more and adds waste/oxygen load, under costs less) or remove the ration choice. Regression: positive - choosing `over` raises feed cost and lowers oxygen while `plan` stays balanced; negative - the 100c/fingerling base charge is unchanged once.
- **FP-32 (Medium, also stage 8/12)** - the stocking debit is booked to the `livestock` asset and never relieved at harvest or sale; the fish inventory lot is not recognised in the ledger, so the balance sheet accumulates a phantom asset and the sale credits full `livestock_sales` income with no cost of goods.
- **FP-33 (Low)** - `manage_fish_pond` repair reads a `points` argument the generated schema rejects.

## Proposed regressions

- Positive: `over` ration for N nights leaves lower `healthPct` and higher mortality than `plan`, and `under` leaves lower `growthDays`; each is visible in `get_fish_pond_status`.
- Negative: a caller cannot pass a ration cost or a feed quantity; the 100c/fingerling charge posts exactly once at stocking.
