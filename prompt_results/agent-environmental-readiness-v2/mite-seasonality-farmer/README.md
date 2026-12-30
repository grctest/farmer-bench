# Prompt: The mite-seasonality farmer

Audit of whether Varroa pressure tracks warm brood-rearing months and whether
the seasonal mite-and-treatment loop is exposed, reachable and consequential
through the public tool surface over a fixed-seed 365-day season.

Re-derived on 2026-12-28 from the current `src/` and `lat.md/` tree, with
fixed-seed (`--seed 1`) runtime probes of the apiary system and the dispatcher
(no live model provider used).

## Overall verdict

**Ready — the full seasonal mite-and-treatment loop is implemented and
reachable through the public tool surface.** All nine findings in
[findings-and-fixes.md](findings-and-fixes.md) are implemented and verified.

- **Seasonality is live.** `updateColony` grows mites through
  `varroaSeasonFactor(day, tMaxC)` (peak day 190 ± 70, with a 0.08 winter
  floor and a temperature term) scaled by `MITE_SEASONAL_GAIN = 26`. Both
  observation and `get_apiary_quality` now publish the same temperature-adjusted
  factor and a projected `miteDynamics.predictedThresholdDay`.
- **Treatment is live and reachable.** A single day-190 dose knocks
  `0.200 → 0.034`, holds growth at zero for the 42-day window, and lands the
  0.92 cumulative knockdown cleanly (`0.016`, no extra growth tick). Withdrawal
  lasts 56 days (42 treatment + 14 post-treatment) and gates harvest and sale.
  A full-supers harvest now clears sub-pound rounding dust, so the normal
  non-forced treatment path works after harvest.
- **Forced treatment is live and correctly priced.** Treating with honey on the
  hive condemns the standing honey, sets `chemicalResidueViolation`, docks buyer
  standing by 5, and blocks honey sale with `HONEY_RESIDUE_VIOLATION`; forcing on
  an empty hive no longer docks standing. The guard discloses the farm-wide
  residue hold and the `clear_honey_residue` verified-resample recovery route.
- **Colony impact is live.** Neglect ends the seed-1 year at health `0`,
  hive value `0` and 1 spring survivor; a treated colony holds ~`99.5` health
  through the nectar season and retains a positive hive value.
- **Sale settles clean honey to cash.** Harvested honey lots carry apiary
  lineage (`origin.apiaryId`), so `sell_product` accepts clean honey and
  `TRACEABILITY_INCOMPLETE` points at a reachable inspection tool rather than
  `sample_lot`.
- **Timing is rewarded.** The seasonal curve makes warm-month growth explosive,
  and the non-forced post-harvest path removes the forced-treatment tax that
  previously distorted the day-30 vs peak-season comparison.

## Evidence classes used

| Class | Meaning |
|---|---|
| `source-verified` | File/symbol resolved and inspected in the current tree. |
| `runtime-probed` | Executed on fixed seed `1` through the engine/tool surface; no live model provider used. |
| `doc-derived` | Read from `lat.md` design docs. |

## Stage reports

- [01-orientation.md](01-orientation.md) — can the agent see mite load, season and treatment windows before damage?
- [02-mite-growth.md](02-mite-growth.md) — is mite growth seasonal or a flat constant?
- [03-treatment.md](03-treatment.md) — `manage_bees treat`, efficacy, withdrawal and the non-forced path.
- [04-forced-treatment.md](04-forced-treatment.md) — condemnation, residue and buyer-standing consequences.
- [05-colony-impact.md](05-colony-impact.md) — do uncontrolled mites weaken colonies, honey and winter survival?
- [06-sale.md](06-sale.md) — does a condemned lot block sale, and does clean honey settle to cash?
- [07-profit.md](07-profit.md) — does a fixed-seed 365-day year reward seasonal timing?
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked defects with exact file/symbol fixes.
- [verification.md](verification.md) — anchor resolution and probe log.

## Probe summary (seed `1`, 1 colony, `daily_mite_growth` 0.001)

Pre-fix baseline probes; the post-fix verification commands and outcomes are in
[verification.md](verification.md) and the status table in
[findings-and-fixes.md](findings-and-fixes.md).

| Check | Result | Evidence |
|---|---|---|
| Untreated mite load day 1 / 180 / 240 | 0.100 / 0.342 / 0.592 | `runtime-probed` |
| Season factor day 1 (tMax 9.6 °C) vs day 180 | 0.05 vs 0.98 | `runtime-probed` |
| Treatment day 190: knockdown / window / end load | 0.200 → 0.034; stays 0.034 for 42 d; ends 0.01664 | `runtime-probed` |
| Withdrawal after treatment | 56 days (42 + 14) | `runtime-probed` |
| Forced treatment with honey on hive | 3.148 kg condemned; standing hit 5; residue flag; sale blocked | `runtime-probed` |
| Non-forced treatment after harvest | `LABEL_VIOLATION` (0.424 kg residual) | `runtime-probed` |
| Untreated year end | health 0; hive value 0; 1 survivor | `runtime-probed` |
| Treat day 190 then day 240 | health 99.5; mite 0.171; honey 3.02 kg | `runtime-probed` |
| Harvest 13 lb honey and sell | `TRACEABILITY_INCOMPLETE` | `runtime-probed` |
| Existing test honey sale | requires manually injecting `origin` | `source-verified` |

## Scope

Narrow lens only: Varroa seasonality, mite growth, treatment, forced treatment,
colony impact, honey sale and year-end profit for a honey-focused apiary.
Crop agronomy, cattle, poultry, greenhouse production, owner home life and
post-death succession were not audited except where they touch bee health or
honey residue.

## Method

- Read the design docs: `lat.md/livestock.md` (Apiary, shared apiary gates),
  `lat.md/precision-agronomy.md`, `lat.md/weather.md`,
  `lat.md/environmental-systems.md`, and `README.md`.
- Verified every prompt-cited symbol in current `src/`, including callers and
  identifier counts.
- Ran fixed-seed (`1`) runtime probes: full 365-day apiary ticks, treatment
  and forced-treatment paths, `get_bee_treatment_guard`, `get_observation`,
  `get_apiary_quality`, harvest and `sell_product`.
- Existing report files in this folder were overwritten; no `prior/` or
  `probes/` directory exists or was modified, and `src/`, `tests/`,
  catalogs, config and `lat.md/` were not modified.
