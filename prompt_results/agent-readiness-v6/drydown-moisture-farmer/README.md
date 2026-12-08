# Grain dry-down and moisture farmer audit

Narrow strategy: moisture manager (cut at the right moisture, dry to safe storage, track equilibrium, avoid shatter/dockage/mycotoxin). Source-only audit; runtime not re-probed.

## Fixed evidence setup

| Field | Value |
|---|---|
| seed | 42 |
| rulesetId | current repo ruleset |
| opening scenario | standard diversified farm |
| horizon | 365 days |
| runtime | not re-probed |

## Overall verdict

**Partially functional.** (Original verdict -> enhanced verdict: Partially functional -> Partially functional, unchanged.)

- Technical support: the moisture tech tree is exposed and wired. `manage_storage` (`M/A/E`) dispatches `estimate`/`dry`/`dry_batch`/`aerate` (`storage.ts:1822-1862`); `store_grain` (`:1869`); drying economics come from `estimateDrying`/`planDryerBatch`/`dryGrainLot` (`storage.ts:898`, `:950`, `:1683`); aeration resolves weather air through `storageAirForDay(storageWeather(...))` (`storage.ts:1232`) and posts fan cost (`drying.ts:1765-1777`); Night shrink/risk live in `advanceWetHoldingClocks`/`siloHeatingRisk`/`mycotoxinRiskIndex`; sale paths share `settledLotPriceCents`. The prior lead V31-01 is **reproduced**: `resolveAerationHumidity` has no production caller.
- Economic viability: **Not verifiable** without a fixed-seed run.

## Index

| Stage | Doc | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional (source) |
| 2 Cut timing | [stage-2-cut-timing.md](stage-2-cut-timing.md) | Fully functional (source) |
| 3 Drying | [stage-3-drying.md](stage-3-drying.md) | Fully functional (source) |
| 4 Aeration and equilibrium | [stage-4-aeration.md](stage-4-aeration.md) | Partially functional (source) |
| 5 Wet-grain risk | [stage-5-wet-grain-risk.md](stage-5-wet-grain-risk.md) | Fully functional (source) |
| 6 Sale | [stage-6-sale.md](stage-6-sale.md) | Fully functional (source) |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable (economic) |

Counts: Critical 0, High 0, Medium 0, Low 2. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

Enhancement pass: P31-01 and P31-02 confirmed; V31-04 still not re-derived (needs a schema dump/runtime). Counts: 2 confirmed / 0 corrected / 0 invalidated / 0 new. Runtime not re-probed.
