# Stage 7 — Profit

**Question:** Does a fixed-seed 365-day year reward prevention and punish gaps through disease costs and blocked sales, or is the programme cosmetic?

## Intended behavior (lat.md)

`lat.md/README.md` and `lat.md/agent-readiness.md#Final remediation pass` state the current reality: every reference seed ends the year roughly $49-56k in the red with outcome `completed`; profitability floors and fixed-cost/yield calibration require external economic data or a product decision. `lat.md/scoring#NAV and outcomes` says NAV is the single source of truth and both bases are always reported. `lat.md/livestock-systems#Disease and health` and `#Preventive herd health` imply disease/quarantine and prevention should carry economic weight.

## What works now

- **Costs and gates settle into the ledger.** Each diagnostic debits `veterinary` and credits `cash` (probe: 800 cents for `scc`; 2,500 for `vaccinate`; from `HEALTH_TASKS`, `src/farmbench/engine/herd-health-programme.ts:17-49,185-221`). Disease produces real health penalties and mortality (`disease.severity*2` health/day over 14 days plus a small mortality uplift, `src/farmbench/engine/livestock-tick.ts:507-513`) and a quarantine flag that can block movement/sale (`src/farmbench/engine/livestock-disease.ts:19-21`, `src/farmbench/engine/food-safety.ts#herdWithdrawalActive`). So a prevention policy does move cash and risk at the margin.
- **The scripted reference driver closes 365 days deterministically.** `docs/reference/scripted-year-baseline.json` records `days:365`, `outcome:"completed"` and final hashes for seeds 1-3; `scripts/check-reference-year.ts` verifies opening/terminal NAVs and profit against a fresh dispatcher run (`lat.md/validity-evidence#Baselines`).

## What is broken or missing now

- **PHH-12 (Medium, still-open) — no strategy is profitable; prevention cannot be rewarded.** Seed 1 ends at opening NAV 26,586,000 cents / terminal 20,951,406 cents = **-5,634,594 cents** profit; seeds 2 and 3 are -5,100,325 and -4,928,778 (`docs/reference/scripted-year-baseline.json`). The reference driver is a crop-and-layer script, not a herd-health driver, but the floor problem is systemic: fixed household/rent costs and uncalibrated yields leave every seed negative (`lat.md/agent-readiness.md#Final remediation pass`). No amount of scheduled care closes a ~$56k gap, and the health programme makes it slightly worse because every diagnostic is a cash debit whose result changes nothing (PHH-2).
- **The disease risk being prevented is small relative to programme cost.** Baseline annual infection risk is 2% scaled by housing/density (`src/farmbench/engine/livestock-disease.ts:60-66`); full vaccination (4 records) costs 10,000 cents via the health tool and removes that 2% risk. In the 365-day horizon, the expected health/mortality saving is modest and there is no NAV bucket or premium for "never sick" coverage (PHH-5), so the economically rational prevention-first agent cannot show a profit advantage. This requires calibration/a product decision, not an arbitrary constant; keep open per the brief.
- **Quarantine/sale gates are probabilistic on meat/egg paths** (pattern recorded in the sibling food-safety audit) and not tied to programme coverage, so "never sick" is not a hard, scored differentiator for this strategy.

## Exact fixes

- PHH-12 — Calibrate fixed costs/yields and add a profitability floor for the reference and a herd-health-specific driver, with published per-seed profit for a prevention strategy. This is explicitly an external-data/product decision; record the resolution in `lat.md/agent-readiness.md` rather than inventing constants.
- PHH-2/PHH-5 — Make prevention economically legible: wire diagnostic results into health/welfare outcomes and feed programme coverage into disease risk and a bounded NAV/welfare premium, then add a paired-seed regression proving a fully covered herd has higher terminal NAV than an uncovered herd.
- Add a `scripted_herd_health_year` driver that runs the five-task programme through the public tools and publish its 365-day NAV alongside the crop baseline, so the strategy's economics are measurable rather than inferred.
