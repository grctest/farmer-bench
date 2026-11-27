# Findings and fixes — winter-colony-survival farmer

Severity-ranked findings from an original source audit of the current codebase (no live model provider; read-only probes only). Every section-4 symbol was opened in source and callers traced across `src/`, `tests/`, `docs/` and `lat.md/`. Profit evidence is the committed `docs/reference/scripted-year-baseline.json`.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| W37-01 | **High** | Feed deficit is zeroed before the calibrated winter-loss draw, so feed shortfall cannot raise winter loss. | 2, 3, 7 |
| W37-02 | **High** | No fixed-seed apiary strategy/counterfactual; `apiary_season_loop` is inspect-only and the reference year has no apiary. | 7 |
| W37-03 | Medium-High | Two winter-ration bases: feed tool uses catalog 15 kg, tick uses calibrated 27.2 kg → misleading feed ETA. | 1, 3 |
| W37-04 | Medium | Winter colony removal drops `valueCents` with no loss ledger entry. | 2 |
| W37-05 | Medium | `get_apiary_quality` omits reserves/deficit/starvation/survivors that observation exposes. | 1, 3 |
| W37-06 | Low | README profit figures disagree with the committed baseline. | 7 |
| W37-07 | Info (works) | Winter curve, dual-window starvation, queen checkpoints/recovery, seasonal mites, observation/schema exposure, settlement/NAV paths. | all |

---

## W37-01 — High — feed deficit erased before winter-loss draw

- **Evidence:** `src/farmbench/engine/bees-winter-storage.ts:53-67` sets `winterFeedDeficitKg = 0` when `day === 365 && night` after applying the direct shortfall penalty. `src/farmbench/engine/bees.ts:1199-1218` then runs the winter-loss draw in the same tick and passes `feedDeficitKg: entry.winterFeedDeficitKg ?? 0` from the just-built `apiary` array into `winterLossFraction` (`src/farmbench/engine/calibrated-livestock.ts:361-378`). The feed share (up to +0.20 loss) is therefore always zero at the only winter-loss settlement.
- **Why it blocks the scenario:** the persona's core pre-winter feeding decision cannot change how many colonies survive; only generic starvation health/population loss applies. "Feed colonies to avoid winter ration shortfalls" is not connected to survival.
- **Fix:** pass the pre-settlement deficit into the loss call (capture `entry.winterFeedDeficitKg` before `settleApiaryWinterAndStorage`, or defer the reset until after the survivor filter in `bees.ts:1239`). Add a seed-1 test asserting a starved hive has a higher per-hive loss probability than a fed hive, all else equal.

## W37-02 — High — no fixed-seed apiary profitability evidence

- **Evidence:** `src/farmbench/runner/lifecycle-drivers.ts:765-772` runs `apiary_season_loop` with `manage_bees {action:'inspect'}` only; `src/farmbench/engine/scenario.ts:501` opens with `apiary: []`; `docs/reference/scripted-year-baseline.json` has no apiary/pollination/winter mechanic scenario and seed 1 profit −470,673 (`profitable:false`). `runner/lifecycle-drivers-environmental.ts:126-154` does not transform apiary state; its `honey_grade` lens (`:66-82`) is exercised only by `tests/unit/scoring/environmental-quality.test.ts`.
- **Why it blocks the scenario:** there is no published fixed-seed experiment showing that overwintering skill pays, so profit stage cannot be verified rather than inferred.
- **Fix:** implement a `winter_survival` driver and paired counterfactual as described in `stage-7-profit.md`; add mechanic scenarios and a profitability floor check.

## W37-03 — Medium-High — split winter-ration basis

- **Evidence:** `src/farmbench/engine/bees.ts:783,1079` and `bees-winter-storage.ts:69` use `calibratedWinterRationKg()` ≈27.2 kg; `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:323-337` computes `dailyRationKg` from `winter_feed_target_kg = 15` (`catalog/data/apiary/apiary.json:19`). `beeFeedTicksRemaining` (`operational-rule-helpers.ts:77-92`) is fed by both.
- **Why it blocks the scenario:** the ETA returned by the feed tool is ~1.8× the ETA in observation/quality, so an agent buying syrup from the tool result under-provisions and starves.
- **Fix:** import and use `calibratedWinterRationKg()` in `manageBeesFeed`; share one `winterTicks` helper; add a tool/dispatcher test asserting feed-tool ETA equals observation ETA after a feed action.

## W37-04 — Medium — silent colony-removal valuation

- **Evidence:** `src/farmbench/engine/bees.ts:1239-1243` replaces `apiary` with survivors without posting a `losses`/`apiary` ledger entry for removed `valueCents` (contrast forced-honey condemnation at `registry-livestock-bees-actions.ts:617-635`).
- **Why it blocks the scenario:** winter loss changes NAV but leaves no auditable cash-equivalent loss event; conduct/profit attribution is weaker.
- **Fix:** post a balanced `losses`/`apiary` entry for removed colony value in the winter block.

## W37-05 — Medium — quality tool omits reserve/deficit fields

- **Evidence:** `src/farmbench/tools/registry/foundation.ts:560-584` exposes feed ETA and `winterRisk` but not `syrupReserveKg`, `winterFeedDeficitKg`, `starvationTicks` or `springSurvivors`, all present in `src/farmbench/engine/observe-views.ts:1491-1502`. `apiaryAlerts` (`bees.ts:672-682`) names no lot/quantity.
- **Why it blocks the scenario:** the named orientation tool cannot tell the agent how much syrup to buy or that a deficit has accumulated.
- **Fix:** mirror the observation fields into `apiaryQuality()` and add `enablingTool`/`inventoryLotId`/`quantityKg` to the feed alert.

## W37-06 — Low — documentation drift

- **Evidence:** `README.md:3` quotes seeds 1–3 as −478,835 / +945,707 / +1,469,650; baseline artifact says −470,673 / +883,993 / +1,511,275.
- **Why it blocks the scenario:** an agent calibrating expectations from the README uses stale profit bands.
- **Fix:** regenerate README figures from the artifact.

## W37-07 — Info (verified working, no fix required)

- Apiary tick in canonical order and assembled by `createStandardSystems` ([[lat.md/simulation#Tick ordering]]); 1460-tick clock.
- Winter curve wired (`bees.ts:1199-1257`), dual-window deficit/starvation (`bees-winter-storage.ts:53-85`), three queen-failure checkpoints and requeening recovery (`bees.ts:807-829,1025-1039`), seasonal mites (`bees.ts:963-967`).
- All enabling bee arguments are expressible (`input-schema-fallbacks.ts:346-478`); guard is state-aware (`tools/livestock/bees.ts:14-77`).
- Pollination settlement, honey harvest/grading/sale and dual-basis NAV are real state/cash paths (`bees.ts:1279-1407`, `scoring.ts:343-349`).

## Resolved since the prior audit

- Prior F-01 (dead winter curve): now wired at `src/farmbench/engine/bees.ts:1199-1257` with `apiaryWinterSurvivors`/`winterLossFraction` (`calibrated-livestock.ts:313-320,361-378`).
- Prior F-02 (day-60-only, non-lethal ration penalty): dual windows + lethal shortfall at `bees-winter-storage.ts:53-67`; calibrated ration at `calibrated-livestock.ts:323-325`.
- Prior F-03 (feed-tick notice only): starvation debit at `bees-winter-storage.ts:69-85`.
- Prior F-04 (mite growth self-arrests): health floor + seasonal gain at `apiary-quality.ts:54,88-99` and `bees.ts:52,963-967`.
- Prior F-06 (queen failure single roll / requeening inert): checkpoints and recovery at `bees.ts:807-829,1025-1039`.
- Prior F-07 (stateless guard, missing observation fields): `tools/livestock/bees.ts:14-77`, `observe.ts:264-293`.

## Recommended fix order

1. **W37-01** — reconnect feed deficit to winter loss (lens has no survival edge without it).
2. **W37-03** — one ration basis so feed decisions are correctly priced.
3. **W37-02** — add the driver/counterfactual and publish a NAV band.
4. **W37-05, W37-04** — expose reserves in the named tool and book removal losses.
5. **W37-06** — align documentation.
