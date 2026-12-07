# Stage 5: Zone value

Is `zoneCropValues` consumed by scoring to produce NAV, or left as an unused reader?

| Gate | Status |
| --- | --- |
| Exposed | Yes |
| Reachable | Yes, inside NAV |
| Executed | Every score of a zoned run |
| Effective | Yes |
| Observable | Yes (NAV growing/perennial buckets) |
| Settled | Yes (score breakdown) |
| Repeatable | Yes |

## Trace

- Tool/schema: none; scoring helper.
- Registration/availability: `zoneCropValues` at `engine/realism/zone-nav.ts:21`.
- Handler: sums live zone stands (excluding failed), prices them with
  `growingCropValueCents`/`perennialStandValueCents`, scales each by the field/zone `qDay`
  factor clamped to `[0,1]`, then applies `fieldZonesYieldFactor` (`zone-nav.ts:32-74`).
  Returns `null` when no zone stands exist so the caller falls back to the field stand.
- Engine mutation: none.
- Scheduler/Night caller: called from `cropAssetValues` inside the NAV fold
  (`engine/scoring.ts:1191-1220`, call at `:1197`), reached by `computeNav`/`scoreFarmRun`
  (`scoring.ts:1028`).
- Persisted state/invariants: reads `state.gridQuality` and zone stands.
- Observation/alert: NAV buckets `growingCrops`/`perennialStands`.
- Ledger/NAV: directly included in NAV totals (`navAssetTotalCents`,
  `scoring.ts:1116`).
- Source symbol: `zone-nav.ts:21`, `scoring.ts:1197`.
- Evidence class: source-verified.

It is not a test helper: it is the zoned-field branch of NAV valuation, and the fallback to
the field stand prevents double counting.
