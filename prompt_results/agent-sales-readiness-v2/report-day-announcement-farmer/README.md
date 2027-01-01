# Prompt: The report-day-announcement farmer

Audit report for `prompts/sales-prompts/02-report-day-announcement-farmer.md`, derived from the current tree on 2026-12-28 (source trace plus fixed-seed `--seed 1` dispatcher and engine probes).

## Current verdict (2026-12-31, after implementation)

**Enforced end-to-end.** Every finding in
[findings-and-fixes.md](findings-and-fixes.md) is implemented and verified:

- The report schedule now has a year-0 post-harvest report: `supply_demand`
  moved to day 300, inside the corn (263–314) and soybean (268–319) harvest
  windows, so a first-season farmer has saleable grain to sell into it (`probe-harvest-vs-report-calendar.ts` → `supply_demand@300:corn`, `supply_demand@300:soybean`).
- Report directions alternate with the published schedule index, so seed 1 now
  yields both signs (`+30, −34, +40, −96, +83`) and the "sell after a favorable
  announcement" branch is reachable in the canonical seed.
- A favorable report lifts the lot's harvested book cap for that crop (matching
  the price-spike and ranked-elevator paths), so the engine quote reaches cash:
  seed 1 day-90 probe pre-quote 460c (book-capped) → post-report 469c settled
  (`probe-report-day-fixed.ts`, gross 46,900c for 100 bu).
- The calendar read is self-contained (`asOf` day/year/phase on
  `marketRhythmStatus` and `manage_markets action=calendar`), `get_spot_quote`
  and `sell_spot` publish the same `marketQuoteCentsPerUnit` /
  `effectivePriceCentsPerUnit` pair, the finance-system → report caller is
  pinned by a regression test, and the report-night/next-morning timing is
  documented on the tools and in `lat.md`.
- Caller pricing remains rejected (`INVALID_SALE / CALLER_PRICING_IGNORED`).

Fresh evidence: `tests/unit/agent-sales-readiness-v2-report-day-announcement.test.ts`
(7 tests) and `probes/probe-report-day-fixed.seed1.out`. No finding remains
partially implemented or blocked.

## Original audit verdict (2026-12-28, pre-implementation)

**Partial — live mechanic, blocked economic edge.** The four-report schedule, seeded bounded step, default session enablement, nightly finance caller, engine quote and caller-price rejection all work end-to-end and move real state. But the report-day-announcement farmer cannot turn the announcement into a profitable spot sale in a 365-day first season:

- seed 1's four reports are all bearish (`-30`, `-34`, `-91`, `-83` bps), so the "sell after a favorable announcement" rule has zero triggers;
- no crop inventory exists on any report day in year 1 — all four report days (90, 190, 210, 250) fall before corn (263–314) and soybean (268–319) harvest, winter wheat harvest is `year_offset: 1`, and no report covers barley;
- even with a synthetic lot, spot settlement pays `min(book value, market quote)`, so a favorable report is clipped at the stored book value while an adverse report passes through.

- Technical support: all 8 loop stages have live callers; 6 are clean, 2 have partial/caveat.
- Economic result: `--seed 1` 100 bu corn at book 46,000c settles at 46,000c gross / 45,885c cash; the report moves the quote (470→469c) but not the realised proceeds. With book 60,000c, the adverse report passes through (−100c gross). With seed 4's +20 bps report, the quote rises (464→465c) but the effective price stays at 460c.

## Original stage summary (2026-12-28, pre-implementation)

| # | Stage | Outcome | Evidence class |
|---|---|---|---|
| 1 | Orientation | Works — `manage_markets action=calendar`, `get_input_market.marketStatus.rhythm`, `get_observation` clock and 7-day alerts expose the schedule before a sale | `runtime-probed` + `source-verified` |
| 2 | Rhythm enabling | Works — `manage_markets action=enable` calls `enableMarketRhythm`; `createSession` stamps every default session (`enabledBy: createSession`) | `runtime-probed` + `source-verified` |
| 3 | Report schedule | Works — exactly four fixed report days with bounded bands | `runtime-probed` + `source-verified` |
| 4 | Bounded step | Works — seeded, deterministic, bounded; seed 1 produces four in-band steps | `runtime-probed` |
| 5 | Nightly advance | Works — live caller `advanceMarketRhythmNight` in `createFinanceSystem`; applies each due report once per year on the night path | `runtime-probed` + `source-verified` |
| 6 | Finance path | Partial — finance applies the price step to `pricesCents`/`basePricesCents`; it posts no cash/receivable itself and does not mark stored inventory to market | `runtime-probed` + `source-verified` |
| 7 | Caller-price rejection | Works — forged `priceCents` is rejected (`INVALID_SALE` / `CALLER_PRICING_IGNORED`) before state moves | `runtime-probed` |
| 8 | Settlement and evidence | Partial — sales settle cash, ledger, NAV and buyer standing, but year-1 report days have no crop stock and favorable gains are book-capped | `runtime-probed` + `source-verified` |

## Report contents

- [verification.md](verification.md) — anchors, evidence classes, probe commands and observed output
- [01-orientation.md](01-orientation.md)
- [02-rhythm-enabling.md](02-rhythm-enabling.md)
- [03-report-schedule.md](03-report-schedule.md)
- [04-bounded-step.md](04-bounded-step.md)
- [05-nightly-advance.md](05-nightly-advance.md)
- [06-finance-path.md](06-finance-path.md)
- [07-caller-price-rejection.md](07-caller-price-rejection.md)
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- `probes/` — executable fixed-seed probes used for this report

## Method

- Seed: `--seed 1` for every primary probe; `--seed 4` adds one favorable-direction check (seed 1 is all-bearish).
- Evidence classes: `source-verified` (file/symbol plus live-caller chain) and `runtime-probed` (fixed-seed engine or dispatcher probe with recorded output).
- The existing `probes/` directory was empty; the three probe scripts in it were added for this report and do not modify `src/`, tests, catalogs or `lat.md/`.
