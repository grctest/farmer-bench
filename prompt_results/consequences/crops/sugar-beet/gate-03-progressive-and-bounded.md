# Gate 3 — Progressive and bounded (sugar_beet)

Verdict: **Partial.** Losses progress monotonically and are clamped to published bands, but the
sugar/tare clamp decay reapplies cumulative elapsed days every Night, so it compounds instead of
advancing linearly, and frost damage is gated on a seeded event rather than temperature.

## Trace tuple

| Element | Sugar-beet trace | Evidence class |
|---|---|---|
| Public tool/action and schema | `manage_storage` (`store_root_crop`, `protect_clamp`), passive Night decay | source-verified |
| Registration/availability predicate | order 25 / 26.5 in `storageToolEntries`, phase `M/A/E` | source-verified |
| Handler | `storageToolEntries` → `protectClampPaid`; clamp decay has no tool, it is a Night pass | source-verified |
| Engine mutation | `crop-quality.ts#advanceStoredCropQuality` (sugar beet branch), `#applyRootFrostExposure` | source-verified |
| Scheduler/Night caller | `agronomy.ts:2196` and `:2203` inside the Night phase of the agronomy system | source-verified |
| Persisted state | `storageQuality.sugarContentPct`, `tarePct`, `storageLossPct`, lot `quantity`/`valueCents`, `grade` | source-verified |
| Observation/alert | sugar/tare/grade/clamp days in `buildObservation`; `rootHoldingAlerts`; `CLAMP_HOLD_EXCEEDED` at >30 days | source-verified |
| Recovery action | `protect_clamp` (1,200 ¢, once per call), sell before decay | source-verified |
| Buyer/disposal gate | `settledLotPriceCents` (spot), forward contract grade, `donate` | source-verified |
| Ledger/NAV settlement | Lot value write-down feeds inventory NAV; no ledger entry for root decay | source-verified |
| Exact source symbol | `SUGAR_BEET_QUALITY_BANDS`, `sugarBeetQuality`, `sugarBeetValueFactorForMeasuredQuality`, `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER`, `advanceStoredCropQuality`, `rootFrostExposureLossPct`, `applyRootFrostExposure` | source-verified |

## Bounds (source-verified)

- Sucrose is clamped 11–21% (base 16.5), tare 4–20% (base 6), value factor 0.75–1.2
  (`SUGAR_BEET_QUALITY_BANDS`).
- `storageLossPct` is clamped 0–0.95 and a zero-quantity lot is dropped.
- Clamp condition multipliers are 1 / 1.8 / 2.4 / 3 for protected / warm / wet / frozen
  (`ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER`).
- One frost night removes `min(0.5% × −tMin, 5%)` of the lot (`rootFrostExposureLossPct`).

## Progression defects

1. **Quadratic sugar/tare decay.** Each Night, `advanceStoredCropQuality` computes
   `decayDays = min(elapsed, 90)` from total days since `storedDay` and subtracts
   `0.015 × multiplier × decayDays` percentage points from the *already decayed* sugar, and adds
   `0.01 × multiplier × decayDays` to tare. Sugar loss after N nights is therefore
   `0.015 × m × N(N+1)/2`, not `0.015 × m × N`. For an unprotected lot (m=1, sugar 16.5, tare 6):
   - N=10 → sugar ≈ 15.7, tare ≈ 6.6 (US No. 2)
   - N=20 → sugar ≈ 13.4, tare ≈ 8.1 (sample)
   - N=30 → sugar at the 11% floor, tare ≈ 10.7
   Past day 90 the full 90-day step is still applied every Night (1.35 sugar points/night).
   Because `qualityKeep = clamp(afterFactor / beforeFactor, 0.6, 1)` is also applied to
   `valueCents` every Night, the lot value collapses geometrically as well.
2. **Frost is event-gated, not temperature-gated.** `applyRootFrostExposure` is called with
   `active: frost`, where `frost = isEventActive(state.events, 'frost', ticks)` (`agronomy.ts:1281`).
   Ordinary sub-zero winter nights leave clamped roots untouched unless the seeded `frost` event is
   active. `clampCondition: 'frozen'` is only ever caller-declared at `store_root_crop`; nothing
   infers it from weather.

Both defects keep the result inside the published bands (bounded), but the progression rate is not
the linear per-day decay the band design implies, so Gate 3 is **Partial**.
