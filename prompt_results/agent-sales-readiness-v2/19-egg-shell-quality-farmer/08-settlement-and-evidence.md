# 08 — Settlement and evidence: 365-day cash, receivables, NAV and standing

Docs: `lat.md/enterprise-economics.md#Chains and sale paths`, `lat.md/livestock.md#Herds`.
Source: `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (settlement lines 1320–1760), `src/farmbench/tools/registry/markets.ts` (sale friction), `src/farmbench/engine/reputation.ts#recordSaleReputation`, `src/farmbench/engine/scoring.ts#computeNav`.

## Does the value actually land? — yes, while the flock lives

Fixed-seed (`seed 1`) best-effort season, range housing (freerange, `move_herd`), registered poultry cycle, daily feed (`layer-ration`), daily water, daily `manage_livestock action=collect`, daily `sell_product`:

| Day | Cash (c) | NAV (c) | Head | Flock health | Sales | Revenue (c) |
|---:|---:|---:|---:|---:|---:|---:|
| 1 (open) | 10,000,000 | 22,137,700 | 60 | 100 | 0 | 0 |
| 30 | 9,821,244 | 22,077,373 | 35 | 46.46 | 29 | 26,373 |
| 60 | 9,773,645 | 21,990,460 | 12 | 0 | 30 | 27,052 |
| 90 | 9,710,119 | 21,865,937 | 3 | 0 | 30 | 27,052 |
| 120 | 9,423,292 | 21,531,539 | 0 | 0 | 30 | 27,052 |
| 358 (bankrupt) | −316,674 | 6,653,141 | 0 | 0 | 30 | 27,052 |

- Egg revenue **does** land in cash: 30 sales, 27,052 c gross over the first ~60 days, first sale on day 2, `priceCentsPerUnit 320`, `eggShellQualityMultiplier 1`, `eggHousingPremium 1.12`, welfare multiplier ~1.04.
- The run went bankrupt on day 358 (`cash −316,674`), with 272 `INSUFFICIENT_INVENTORY` collect attempts and 55 `CLINICAL_SICK` sale refusals after the flock died; `shellMin`/`shellMax` were both 100 for all 365 days.
- Processor channel (probed separately) lands in `receivables`, not cash: `channel:'processor'` → `scheduledId PROC-0-3-1`, pickup day 17, `revenueCents 2165`, and processor standing 50 → 51.
- NAV moves with the flock's own value (`computeNav`); other farm overheads dominate day-to-day cash (cash fell from 10,000,000 c on day 1 to −316,674 c on day 358 — the egg line contributed only 27,052 c of that).
- Beyond the lens: the flock dies by day ~120. `sellFails` on the shorter protected 60-day run were 29 × `CLINICAL_SICK`; health falls ~1.4–2.3/day even with daily feed and water (a separate 25-day health probe showed health 100 → 68 with head 60 → 41 and no disease flag). Running the `manage_litter` chore (litter decays 2/night, `LOW_LITTER_PCT = 40` → −2 health/day) was not done by this probe; the observation exposes `litterConditionPct` but does not push a next action for it. This is a wider poultry-health issue outside the shell-quality lens, but it caps the 365-day egg revenue at ~27 k c.

## The shell/quality value does flow, but the housing/guide premium is the only premium actually reachable

- Every egg sale in the season reported `eggHousingPremium: 1.12` (range) and `eggShellQualityMultiplier: 1` (shell 100 throughout; never falls below 100 without forced molting).
- The seed-1 quality probe shows what would happen if shell degraded: 1,169 c (shell 70/B) and 778 c (shell 60/C) for the same 78-egg lot (see 07). That is a real cash gap, but the agent has no reachable path to it in a year.
- `RANGE_EGG_PREMIUM_PCT` is not involved in any of the settled cash; the live 1.12 comes from `eggHousingPremiumMultiplier` (see 05).

## Verdict for the season evidence

**The mechanics settle real money but the 365-day loop is not a viable shell-quality farming loop.** The reachable value flow is: range housing (+12 % egg price and +5 welfare multiplier) + daily collection/spot sale. The shell-quality part of the lens is a dead branch: shell quality cannot fall without repeated forced molts (which cost more than they ever return and can only cross the `<80` threshold around day 361), and an agent that falls behind on collection hits a quarantined lot whose refusal crashes the dispatcher harness.

## Fixes

- See `findings-and-fixes.md`. The critical ones for this lens are: a reachable shell-quality lever (02), the `LOT_QUARANTINED` result-code registration (03), the `create_housing.predatorProofed` propagation (04), and the `sales.saleableLots` egg quotes (01).
