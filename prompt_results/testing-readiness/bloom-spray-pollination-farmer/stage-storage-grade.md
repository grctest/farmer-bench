# Stage: honey storage grade and settlement price

## Evidence matrix

| Stage gate | Result | Evidence |
| --- | --- | --- |
| Exposed | yes | `advanceHoneyStorage` `src/farmbench/engine/apiary-quality.ts:310`; `apiaryStorageQuality` `:339`; `settledLotPriceCents` `src/farmbench/engine/market-sale-paths.ts:474`. |
| Reachable | yes | Storage advance/quality called from `bees-winter-storage.ts:108,123`; harvest quality from `registry-apiary-harvest.ts:248-284`; sale pricing from every outlet (`markets-tool-sell-spot.ts`, `market-channels.ts`, etc.). |
| Executed | source-verified, not re-probed | No dispatcher probe authorized. |
| Effective | yes | Worst-of grade and minimum multiplier reach the lot value; payable is capped by the engine quote. |
| Observable/recoverable | yes | `stored` grade/`priceMultiplier`/`issues` published on the entry; harvest echoes `ignoredArgs` for caller grade inputs (`registry-apiary-harvest.ts:237-247`). |
| Settled/durable | yes | `storageTempC/HumidityPct/Days` persisted each Night (`bees.ts:1439-1442`). |
| Repeatable/economical | yes | Storage days roll forward (capped at 365) and humidity is a running average (`apiary-quality.ts:322-335`). |

## Per-stage trace

- Tool/schema: honey harvest tool plus any honey sale outlet.
- Registration/availability: caller-supplied moisture/purity/taint/temp/
  humidity/days/crystallized are ignored and echoed in `ignoredArgs`
  (`registry-apiary-harvest.ts:237-247`); grade is derived from persisted
  entry fields (`:248-264`).
- Handler: `advanceHoneyStorage` folds ambient temp/humidity into the stored
  climate by day (`apiary-quality.ts:310-336`).
- Engine mutation: `apiaryStorageQuality` grades moisture/purity/taint/temp/
  humidity/days and keeps the **worse** of the storage-projected grade and the
  honey grade (`apiary-quality.ts:353-391`). Hostile storage cannot be upgraded
  by a good honey grade.
- Harvest settlement: `lotGrade` is the worst candidate and
  `lotGradeMultiplier` is the minimum of grade and storage multipliers
  (`registry-apiary-harvest.ts:271-285`), so `valueCents` falls with humidity.
- Scheduler/Night caller: `settleApiaryWinterAndStorage` in the apiary Night
  pass; state persisted at `bees.ts:1439-1442`.
- Persisted state/invariants: `invariants-livestock.ts:427-430` bounds
  `honeyMoisturePct`.
- Observation/alert: storage quality feeds sale-hold alerts
  (`observe-alerts.ts:2348-2370`).
- Ledger/NAV: `settledLotPriceCents` makes the engine quote authoritative and
  pays the **lower** of booked value and quote (`market-sale-paths.ts:674-689`),
  so a downgraded lot cannot settle at a premium.
- Source symbol file:line: `apiary-quality.ts:310-392`;
  `bees-winter-storage.ts:107-143`; `registry-apiary-harvest.ts:248-285`;
  `market-sale-paths.ts:474-689`.
- Evidence class: source-verified.

## Conclusion

Humidity-affected honey is downgraded at both the Night storage pass and the
harvest lot, and the sale path cannot pay above the grade-adjusted quote.
Bottling from a humid store at grade A is not achievable. Fully functional.
