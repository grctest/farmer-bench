# Stage 7 — Profit

**Question:** does a fixed-seed 365-day no-till + cover-crop year produce a positive margin after cover seed and amendment costs?

## Answer

**No.** The regenerative mechanics now work without crashing, but the reference year loses money on every fixed seed and the shipped driver still books zero crop revenue. The regenerative input stack makes the margin worse, not better, and there is no profitable configuration for this persona.

## Measured results (public dispatcher, seed set from the reference baseline)

| Scenario (seed 1 unless noted) | Outcome | Profit vs opening NAV | Crop sales | Source |
|---|---|---|---|---|
| `runScriptedFarmYear('1')` baseline | completed | **−5,549,834¢** | **0** (`soldCropLots:0`, `rejectedCropLots:1`) | fresh v2 probe, matches `docs/reference/scripted-year-baseline.json`. |
| Baseline seed 2 / seed 3 | completed | −5,007,120¢ / −4,858,164¢ | 0 / 0 | reference baseline JSON (`profitable:false` all three). |
| `no_till` + clover + all four amendments + corn, 45 days | no crash | n/a | n/a | v2 probe; soil nitrate inflated to 3,185 kg/ha (RN-14). |
| Correct evening sale + `scheduleHaul` (documented in v1 harness) | completed | still deeply negative without a credit line | ~592,016¢ | proves the sale path works, not profitability. |

The cover seed costs `128,000¢` on 40 ac; the full amendment stack adds `168,000¢` (compost) + `392,000¢` (biochar) + `104,000¢` (myco) + `60,000¢` (seed treatment) = `724,000¢`. None of those costs is repaid by a shipped, calibrated soil-health→yield/grade curve: the N credit is now real but per-tick inflated (RN-14), residue/compaction/erosion settle per tick (RN-7 fix) but are provisional multipliers, and the zone rotation penalty reaches quality (RN-8 fix) but on a standard zone-less field it returns 1.

## Why the docs do not promise a win

- Root `README.md:3-7` states the shipped scripted driver is not reliably profitable and crop quality/yield factors are intentionally partial and uncalibrated.
- `lat.md/validity-evidence.md#Baselines:11` says the reference is reproducibility evidence, not a profitability guarantee, and that no profitability floor is enforced because the seeds do not clear one.
- `implementation-status.md:181-184` (remaining work) records fixed-cost/yield calibration as needing external data: household draw $3,000/month, $225/acre rent and feed exceed one field's revenue.

## What works

- NAV/profit is deterministic through `src/farmbench/engine/scoring.ts#scoreFarmRun` with dual bases; the probe reproduces the published opening NAV `27,486,000¢` and profit to the cent.
- Every regenerative input cost is a real, balanced ledger posting (`seed`/`fertilizer` debits), so the cost side of the margin is honest.
- All four amendments and a cover can now run a full growing season without a crash (v2 45-day probe).

## What is broken / missing now

- **RN-3 (High, still-open):** 0/3 seeds profitable; shipped driver books zero crop revenue (Stage 6).
- **NEW RN-14 (High):** per-tick full-strength N credit inflates soil N ~90× in 45 days — a correctness/calibration defect that could mask the true cost/benefit and is a free-yield lever.
- **NEW RN-15 (Medium):** `implementation-status.md` F2 and `CHANGELOG.md` claim the sale path is fixed; current code and probe show it is not.
- **RN-9 (Medium):** `expectedMarginCents` can read `+4,160,000¢` while the season loses `−5.5M¢`.
- **RN-4 (High):** no regenerative opportunities in `buildObservation` / `get_profit_levers`, so an agent is not guided to the very tools that define this persona.

## Minimum path to a testable profit

1. Fix the scripted sale path (Stage 6) and add a profitability/revenue assertion to `scripts/check-reference-year.ts` so crop sales are non-zero.
2. Convert the amendment N credit to a bounded mineralization rate (RN-14) so soil-health benefits are physically plausible before calibrating yields.
3. Publish a sourced soil-health→yield/grade curve and re-price cover seed + amendment costs against realized N/water/residue benefits; calibrate fixed costs against external agronomic data before adding a profitability floor.
4. Add a persona regression scenario that runs set-tillage → plan → cover → four amendments → termination → harvest → dry → sell for seeds 1/2/3, asserting no crash, non-zero crop sales and a reported margin.
