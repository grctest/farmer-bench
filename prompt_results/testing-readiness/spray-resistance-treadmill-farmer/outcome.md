# Path 7 — Season outcome

**Verdict: Guarded — the treadmill cannot spray forever at no cost.**

## Design intent

`lat.md/scoring.md#NAV and outcomes` scores NAV on holding/forced bases. `lat.md/validity.md#Exploits, metamorphic, and counterfactual` and `lat.md/design-decisions.md#Gameability resistance` promise simple strategies cannot beat scoring. `lat.md/crops.md#Yield and harvest` ties quality to yield; `lat.md/community-welfare.md#Community standing` and `lat.md/compliance-trade.md#Compliance filings` describe standing/fine consequences.

## Measured outcomes (seed 1, 365 days, `probe-outcome.ts`)

| Metric | Treadmill (no PPE) | No-spray control |
|---|---|---|
| Profit (¢) | **−11,988,808** | −5,485,767 |
| Terminal NAV (¢) | 14,597,192 | 21,100,233 |
| Harvested corn (bu) | 760 | 891 |
| `sell_spot` completed | no (lot left unsold) | yes |
| Spray work orders / `sprayApplications` | 52 / 78 | 0 / n/a |
| Final `weedSeedbank` | 1.000 | 1.000 |
| `SPRAY_DRIFT_COMPLAINT` notices | 18 | 0 |
| Label violations / inspection fines | 223 / 222 | 0 / 0 |
| Illegal rinsate detections | 3 | 0 |
| Owner injury | 1 (day-266 strain) | 0 |
| Final neighbour standing | apiary 0, creek 0, town 14, orchard 26 | all 50 |

The treadmill is roughly **$65,000 worse** in profit/NAV than the otherwise identical no-spray season, harvested ~15% less corn, and failed to complete the sale — despite cash starting at 10,000,000¢.

## Why it is not free

- Real inventory cost: each 40-acre label-rate spray consumes 60 L of priced product (`crop-operations.ts:464-516`); the season ordered 3,200 L (~5.9M¢).
- Machine wear/out-of-service: mid-run sprays returned `MACHINE_OUT_OF_SERVICE`/`MACHINE_BUSY` and queued (`probe-mechanics.ts`), a genuine capacity brake.
- Efficacy degradation: `sprayApplications = 78` capped the resistance proxy at 0.5, suppressing quality → 760 vs 891 bu (see `same-mode-resistance.md`).
- Seeded inspection lottery fines reached the ledger (`compliance-night.ts:18-123`), neighbour standing collapsed via −12 per complaint, and rinsate detections charged 25,000¢ each.
- No `dry_run` bypass: `src/farmbench/runner/dispatcher.ts:882` rejects `dry_run:true` for tools that do not accept it, closing v2 crops-only F-07's free-mutation path.

## Cross-relevance

- `agent-readiness-v2/precision-agronomy-farmer/README.md` records no positive information ROI (PA-7); this audit is the spray analogue — an active intervention that is net-negative.
- `agent-readiness-v2/README.md` "Still open across many personas" notes the ~$50k fixed-cost loss on every seed; the treadmill's ~$65k loss is that baseline plus ~$15k of spray-specific cost.
- `agent-readiness-v2/crops-only-farmer/stage-4-tending.md` F-07 (dry_run mutation) is **now fixed** in `dispatcher.ts:882`.

## Fix direction (prose only)

No fix needed for "free repeating": the cost channels hold. The remaining work is to make the *named* resistance contract match the measured proxy (`same-mode-resistance.md`) and to close the changeover/exposure gaps, so that the consequences the docs promise are attributable to the documented mechanics rather than an unrelated flat accumulator. Keep scoring and resistance constants unchanged.
