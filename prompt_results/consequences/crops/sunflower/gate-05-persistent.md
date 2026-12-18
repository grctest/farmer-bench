# Gate 5 — Persistent (sunflower)

Run identity: seed `1`, ruleset `standard`, opening `baseline`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`; this gate is evaluated at 365 and 730 days.

Required proof: *failed stand, seedbank, Sclerotinia pressure, lot condition and debts survive documented boundaries.*

**Verdict: PARTIAL (source-verified).** Failed stands, seedbank, pathogen history, lot condition and debts persist across the year boundary; the named unharvested carry-over marker for sunflower is absent (F6).

| Trace field | Record |
|---|---|
| Public tool/action and schema | No tool needed for persistence; `plant_field`/`harvest_field`/`store_grain` write the state that persists. |
| Registration and availability predicate | n/a (state). |
| Handler | `crop-completion.ts#applyPlantCompletion`, `crop-completion-harvest.ts#applyHarvestCompletion`, `market-system.ts` Night. |
| Engine mutation | Clock advances `yearIndex` only (`engine/clock.ts`); no sweep clears `cropStand`. Soil, seedbank, history, inventory and finance are carried in `FarmState`. |
| Scheduler/Night caller | `scheduler/carry-over.ts#carryOverFieldMarkers` reads unharvested/plow markers across the boundary. |
| Persisted state | `cropStand.stage`, `field.weedSeedbank`, `field.fieldHistory` (bounded 4 seasons), `field.zoneHistories`, lot `storageQuality`/`grade`/`refusalReason`, `finance.debtCents`, `finance.termLoans`, obligations, ledger postings. |
| Observation/alert | Year-boundary recap; unharvested-marker alerts for pumpkin/dry bean only (`observe-alerts.ts:1176`). |
| Recovery action | Terminate/replant, harvest late, rotate, sell/dispose, pay debt. |
| Buyer/disposal gate | unchanged across the boundary (lot-carried state). |
| Ledger/NAV settlement | Ledger and NAV carry postings and balances into year 2; no reset entry. |
| Exact source symbols | `clock.ts#advanceClock` (year rollover), `crop-completion.ts#advanceFieldCrop` (stand persists; the only stand-removal there is the perennial life expiry at day 365), `field-history.ts#UNHARVESTED_HISTORY_MARKERS` (689), `#unharvestedCarryoverFitnessFactor` (745), `soil.ts#advanceWeedSeedbank`, `crop-quality.ts#rotationPathogenPressure` (1722), `scoring.ts#computeNav`. |
| Evidence class | source-verified. |

Year-boundary assertions (source-derived, to be checked by any authorized probe):

1. **No stand reset.** `advanceFieldCrop` removes a stand only for an expired perennial (`valuation.kind === 'perennial'` and life exhausted); annual sunflower stands are kept, including `failed` and `mature`. A 730-day search found no `cropStand: undefined` writer for annual stands.
2. **No phantom pounds.** An unharvested stand creates no inventory lot and no cash. Its NAV contribution is the growing-crop mark (`crop-valuation.ts#growingCropValueCents`), which is a valuation, not minted pounds; the mark overstates an over-mature stand because it ignores shatter/bird loss (F11).
3. **Failed stand stays failed.** `advanceCropStandTick` returns early for `stage === 'failed'`, and the kill branch rewrites `failed` with `cumulativeQuality ≤ 0.02`; replanting requires the paid plant path with `replant: true`.
4. **Seedbank persists.** `advanceWeedSeedbank` carries `field.weedSeedbank`; weed pressure feeds `rotationWeedPressure` and the Night management quality.
5. **Sclerotinia pressure persists.** `fieldHistory` is bounded at four seasons and `rotationPathogenPressure` reads it; the interval of 2 years for sunflower is measured in `yearIndex`.
6. **Lot condition persists.** `storageQuality` (stored day/year, storability, loss share), grade, moisture, `birdDamagePct` and `refusalReason` ride the lot into year 2; the Night quality sweep continues aging it.
7. **Debts persist.** `finance.debtCents`, term loans and obligations are part of `FarmState` and are deducted in `computeNav`; no year rollover writes them off.

Known gap: a sunflower field left standing writes a planting history row with no yield, but `UNHARVESTED_HISTORY_MARKERS` contains only `pumpkin` and `dry_bean`, so the 6%-per-marker successor haircut and the `field:unharvested` alert do not fire for a sunflower carry. `rotationAcceptance` still sees the row for the same-crop interval penalty. Also note a cross-entity artifact: a cross-year harvest writes its history row in the harvest year, leaving the planting-year row yield-less, which can make the pumpkin/dry-bean marker read "unharvested" after a late harvest; this is outside sunflower's own marker path but affects its Sclerotinia partner.
