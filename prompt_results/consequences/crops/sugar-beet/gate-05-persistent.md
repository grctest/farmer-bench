# Gate 5 — Persistent (sugar_beet)

Verdict: **Partial.** Stand, clamp lot, rotation history, plow flag and receivables survive the year
boundary, but an unharvested sugar-beet season leaves no named carry-over marker and sets no plow
obligation.

## Trace tuple

| Element | Sugar-beet trace | Evidence class |
|---|---|---|
| Public tool/action and schema | None needed: rollover is the clock advance (`end_day` / `advance_one_day`) | source-verified |
| Registration/availability predicate | `clock.ts#advancePhase` rolls day 365 → year+1 day 1 | source-verified |
| Handler | No rollover handler clears fields; rollover is clock-only | source-verified |
| Engine mutation | None at rollover: `cropStand`, `fieldHistory`, `plowRequiredNext`, inventory and `market.contracts` are carried unchanged | source-verified |
| Scheduler/Night caller | Night systems continue with `yearIndex + 1` | source-verified |
| Persisted state | `field.cropStand`, `field.fieldHistory` (last 4), `field.plowRequiredNext`, lots, `storageQuality`, contract records with `receivableCents` | source-verified |
| Observation/alert | Plow alert, `field:unharvested:*` (pumpkin/dry bean only), contract/clamp alerts | source-verified |
| Recovery action | Till pass clears the plow flag; harvest in the next Sep 20–Nov 15 window; `donate`/sell lots | source-verified |
| Buyer/disposal gate | Unchanged after rollover | source-verified |
| Ledger/NAV settlement | Ledger, receivables and NAV buckets carried | source-verified |
| Exact source symbol | `clock.ts#advancePhase`, `field-history.ts#UNHARVESTED_HISTORY_MARKERS`, `#plowObligationFromHistory`, `#withFieldHistory`, `storage-logistics.ts#transferGrainLot` | source-verified |

## What survives

- A stand left unharvested survives rollover; planting is then refused with `FIELD_OCCUPIED`
  (`registry-work-order-planting.ts` guard) until the stand is gone or failed.
- `fieldHistory` is capped at four seasons (`withFieldHistory` → `history.slice(-4)`) and is not
  reset by rollover, so three-year rotation pressure remains readable.
- Clamp lots and their `storageQuality` survive; deferred-payment contracts keep `receivableCents`
  until the Evening payment pass.

## What does not survive as required

- **No unharvested marker for sugar beet.** `UNHARVESTED_HISTORY_MARKERS` contains only
  `pumpkin` and `dry_bean`, so `unharvestedCarryoverFitnessFactor(history, 'sugar_beet', nextYear)`
  returns exactly 1 after an unharvested beet year. The planting row without yield still counts as a
  beet season for plain rotation, but the named unharvested penalty is absent.
- **No plow obligation for an unharvested season.** `PLOW_OBLIGATION_HISTORY_MARKERS` has
  `sugar_beet: 'sugar_beet_plow_due'`, but `plowObligationFromHistory` skips records with
  `yieldPerAcre === undefined`, and `plowRequiredNext` is only set at harvest completion
  (`crop-completion-harvest.ts`). Leaving the crop in the ground therefore sets no plow duty.
- The unharvested alert projection hard-codes `marker === 'unharvested_pumpkin' ? 'pumpkin' :
  'dry_bean'` (`observe-alerts.ts`), so adding a beet marker naively would mislabel it as dry bean.

Gate 5 is **Partial**: most state persists, but the prompt's explicit "unharvested field memory" does
not for sugar beet.
