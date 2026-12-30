# Stage 03 — Feed and nutrition (best and worst)

## Verdict

**Functional at source** for the published ration mechanic: 100¢/fingerling feed
is charged once (bundled with the 200¢ fingerling at stocking), and the ration
choice changes `growthDays` (the weight basis) and health. No feed purchase
happens per visit, and there is no post-maturity feed cost (F-14).

## Evidence matrix

| Stage requirement | Public tool / action & schema | Registration & availability | Handler / engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact symbol |
|---|---|---|---|---|---|---|---|---|
| Feed costs 100¢/fingerling | `stock_fish_pond` (`pondId`, `fingerlings`) | One entry at order 150; provider-visible | `stockFishPond`: `costCents = fingerlings * (FINGERLING_COST_CENTS + FISH_FEED_CENTS_PER_FINGERLING)` = 300¢/fish | — | `fingerlings`, `growthDays=0`, health/survival=100, `ration='plan'` | `get_fish_pond_status` economics | One `Stocking <pond>` posting: debit `livestock`, credit `cash` | `src/farmbench/engine/animal-enterprises.ts#stockFishPond`, `#FISH_FEED_CENTS_PER_FINGERLING`, `#FINGERLING_COST_CENTS` |
| 1.5 lb/fingerling over 120 days | Ration via `manage_fish_pond` (`ration`) | `manage_fish_pond` order 152.6, M/A/E | `careForFishPond` stores ration; Night increments `growthDays` by `1` (plan), `1.25` (over), `0.5` (under), capped at 120 | `advanceAquacultureNight` | `growthDays` and `ration` persisted; `harvestFishPond` applies `min(1, growthDays/120) × 1.5 × surviving` | `fishPondStatus` publishes `growthTargetDays`, `growthDays`, `daysRemaining`, `estimatedHarvestLb` | Harvest mints inventory at 500¢/lb × grade | `advanceAquacultureNight`, `harvestFishPond`, `FISH_GROWTH_DAYS`, `FISH_LB_PER_FINGERLING` |
| Ration changes persisted state | `manage_fish_pond` care | — | `careForFishPond` sets `ration` and charges `500` (plan), `375` (under), `750` (over) | Night reads `pond.ration` | `ration` in `FishPondState`; invariants do not restrict the closed set at runtime | status shows ration | `feed` debit / `cash` credit | `careForFishPond` |
| Overfeed fouls water / underfeed stunts | `manage_fish_pond` | — | `over` adds `+0.2` `resourceStress`, `-3` health and `1.25` growth/day; `under` gives `0.5` growth/day | `advanceAquacultureNight` | `growthDays`, health, survival | `POND_WATER_SHORTAGE` only for water; no feed-specific water-quality field | — | `advanceAquacultureNight` |
| Cost charged once and reconciles | — | — | 300¢/fingerling charged once per stocking; no separate feed SKU/order | — | `fingerlings` prevents restock (`ALREADY_STOCKED`) | — | `livestock` account holds the stocking debit; no relief posting at harvest/sale (see note) | `stockFishPond`, `harvestFishPond`, `sellFish` |
| Feed quality reaches harvest weight | — | — | Weight derives from `growthDays`, not a stored feed quality label | Night | `growthDays` | `estimatedHarvestLb` | Harvest `valueCents` | `harvestFishPond` |

## Trace

1. `stockFishPond` charges `fingerlings × 300¢` once in a single balanced
   ledger entry. The 200¢ fingerling and 100¢ feed components are combined into
   one posting (not split into their own ledger lines).
2. `careForFishPond` stores the ration choice (`plan` / `under` / `over`) and
   charges a ration-scaled care visit fee. It returns `ALREADY_CARED` for a
   second visit on the same pond-day, so a care visit cannot double-charge.
3. `advanceAquacultureNight` reads the persisted ration each Night: plan adds 1
   growth day, over 1.25 (at a health/`resourceStress` cost), under 0.5. Growth
   only advances while `healthPct >= 50`.
4. `harvestFishPond` computes weight as
   `round(surviving × 1.5 × min(1, growthDays/120))` — so the feed/ration path
   visibly changes harvested pounds; a “feed action that changes cash but not
   weight” is not the case.
5. Underfeeding is therefore a real stunt: 120 nights of `under` produce about
   60 growth days and roughly 0.75 lb/fingerling before mortality.

## Gaps / notes

- **F-14** — no ongoing feed or maintenance cost after the 120-day point; a
  mature pond held past day 120 pays only mortality (and optional care), contrary
  to the brief's late-harvest feed-cost expectation.
- The 100¢/fingerling feed cost is included in the `Stocking` ledger amount,
  not a separate feed purchase/posting; the `livestock` asset account is debited
  and never relieved on harvest/sale, so a ledger-only reconciliation shows a
  stranded asset (NAV is computed from state inventory/structures, so NAV is not
  double-counted).
- There is no separate feed inventory or feed quality variable; “fouling water”
  is represented by `resourceStress`/health, not a water-quality field (see
  stage 02/05).
