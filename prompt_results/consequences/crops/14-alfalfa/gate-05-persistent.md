# Gate 5 — Persistent (alfalfa)

Verdict: **supported** (the central multi-year test).

## Trace tuple

- Public action: carry the stand across day 365, repeatedly.
- Handler: `crop-completion.ts:1815-1822` and `agronomy.ts:1385-1390` clear the stand only at day
  365 Night when `yearIndex - plantingYear + 1 >= standLifeYears` (4). Otherwise the stand,
  `plantingYear`, `cutIndex`, quality history and valuation survive.
- Persisted state: perennial `CropStand`, `fieldHistory`, hay lots, `storageQuality`, receivables.
- Year boundary: no silent reset of stand age, missed cuts, bale state or receivables; the new
  crop year inherits the stand.
- Observation: stand age and cut plan renew (`flowerCutCycleForYear` analogue for alfalfa cuts).
- Recovery: terminate and rotate; reseed.
- Ledger/NAV: `perennialStandValueCents` pays in NAV each year with remaining life.
- Exact symbols: `expiredPerennial` (`agronomy.ts:1385-1390`),
  `perennialStandValueCents` (`crop-valuation.ts:75`).
- Evidence class: **source-verified**.

## Caveats

- The stand-age quality factor is double-counted (AL-2) and the floor is unreachable (AL-3).
- No runtime multi-year run was performed.
