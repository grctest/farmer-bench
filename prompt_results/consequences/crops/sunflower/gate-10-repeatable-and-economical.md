# Gate 10 — Repeatable and economical (sunflower)

Run identity: seed `1`, ruleset `standard`, opening `baseline`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`; the repeat row uses the 730-day horizon (two seasons).

Required proof: *a second season (two-year rotation) terminates without harness faults; guard paths fail safely; support cost is separate from viability.*

**Verdict: PARTIAL / NOT RUNTIME-VERIFIED.** The source supports a two-season rotation with a 2-year sunflower interval and no year-boundary reset, and the guard paths I traced fail with coded results rather than throws. No two-year run was executed, so termination without harness faults is not proven, and no economic budget is claimed.

| Trace field | Record |
|---|---|
| Public tool/action and schema | Second-season `plant_field`, `harvest_field`, `sell_spot`, `manage_storage`. |
| Registration and availability predicate | as Gate 1; history and structures carry into year 2. |
| Handler | same handlers; `rotationPolicy: strict` can refuse a repeat. |
| Engine mutation | `rotationAcceptance` interval penalty, `refinedRotationQualityFactor`, history append with 4-season bound. |
| Scheduler/Night caller | year rollover advances `yearIndex`; all systems run again. |
| Persisted state | bounded `fieldHistory`, stand, inventory, ledger, contracts. |
| Observation/alert | rotation reasons in `rotationAcceptance`; `planting_window` deadlines. |
| Recovery action | Rotate to a non-host, or wait the interval. |
| Buyer/disposal gate | unchanged. |
| Ledger/NAV settlement | year-2 opening NAV = year-1 closing NAV (no reset entry). |
| Exact source symbols | `crop-quality.ts#ROTATION_INTERVAL_YEARS` (1680: sunflower 2), `#refinedRotationQualityFactor` (643); `field-history.ts#rotationAcceptance` (149), `#withPlantingHistoryQuality`, `#mergeFieldZoneHistoriesToField`; `markets-tool-sell-spot.ts` severe-moisture guard; `storage.ts#dryBatch`; `logistics.ts#haul_load`; `scheduler/index.ts` carry-over. |
| Evidence class | source-verified design; runtime-probed none. |

Repeatability:

- A second sunflower season one year later is penalised by `rotationAcceptance` (`(2−1)/2 × 0.12 = 0.06`) and by the host-group multiplier in the Night management quality; after two years the interval penalty is zero. History is bounded at four seasons, so old pressure ages out by design, not by a silent reset.
- `rotationPolicy: strict` turns the reasons into `ROTATION_REJECTED`; the default accepts with the penalty (free will).
- No source path clears the stand, lot or ledger at the boundary (Gate 5), so year 2 starts from year 1's state.

Guard-path safety (source-verified):

| Guard | Result |
|---|---|
| Spot sale above the 15% severe moisture gate | `ELEVATOR_REJECTED` with a remediation hint (the hint is wrong for `lb` lots, F1) |
| `dry_batch` on an `lb` lot | `NON_GRAIN_LOT` (coded, no throw) |
| `haul_load` on an `lb` lot | `VALIDATION_ERROR` (coded, no throw) |
| Harvest of a failed stand | `CROP_FAILED`, `terminate before replanting` |
| Harvest before maturity | `CROP_NOT_MATURE` |
| Harvest with forecast frost | `FROST_RISK` with `requiresOverride` |
| Full bin at harvest | order requeued `BIN_FULL` with a notice; stand intact |
| Bankruptcy | dispatcher bankruptcy gate refuses further calls |

I found no source-level throw on the documented sunflower path: the harvest completion `TypeError` for an immature stand is preceded by the tool's `CROP_NOT_MATURE` gate, and the catalog price unit (`lb`) matches the stand unit so the `no compatible reference price` guard cannot fire from catalog data. That is a source argument, not a runtime proof.

Economics (separate from support; no run executed):

| Item | Source-derived value at the catalog ceiling |
|---|---|
| Gross, full stand | 2,200 lb/ac × 25¢ = 55,000¢/ac |
| Specialty premium (gates pass) | 120¢/bu ÷ 30 lb/bu = 4¢/lb → +8,800¢/ac |
| No open buyer contract | ×0.8 → −11,000¢/ac |
| Pollination | ×0.925 .. ×1.075 → −4,125 .. +4,125¢/ac |
| Jun 15 planting | timing 0.87 × final-planting void 0.7 → ×0.609 |
| Bird exposure | up to −30% quantity |
| Grade | US No. 2 −2%, US No. 3 −5%, sample −15%, heat-damaged −30% |

Seed, fertilizer, fuel, hive, haul and drying costs are real debits in the ledger but no complete per-acre budget was executed, so this audit reports mechanism support only. A second season is repeatable in source; profitability is not demonstrated. Seeds 2 and 3 were not probed.
