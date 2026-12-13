# Stage 7 - Profit

Compare timely, mistimed, repeated, and omitted releases through yield, crop sale gates, cash, inventory, and NAV over the fixed-seed 365-day horizon.

Verdict: **Not established** (source-verified economics only; no fixed-seed run).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Cash out | `releaseBeneficials` posts `acres * costCentsPerAcre` to `crop_protection` and credits cash (`beneficials.ts:172-201`). | source-verified |
| Yield in | Suppression raises pest quality, which multiplies cumulative stand quality and therefore harvested yield/value (`agronomy.ts:1033-1034`, harvest settlement). | source-verified |
| Sale gates | Harvested lots sell through `spotQuoteForLot`/`sellSpotLot`; beneficials add no gate or bypass. | source-verified |
| Inventory/NAV | A consumed input lot keeps its `valueCents` (`beneficials.ts:224-233`), so NAV is overstated after a lot-backed release (finding BI-01). | source-verified |
| Mistimed | A release made while the settled guild is not the target pest yields factor 1 (no benefit) but still costs cash: `cropRelevantBeneficialSuppression` with `activePestIds` (`:342-349`). | source-verified |
| Repeated | Same-day duplicates are refused; different-day repeats stack records but suppression takes the strongest efficacy, so a second release adds only persistence (its window extends only if the second record's untilDay is later), at full cost. | source-verified |
| Omitted | Factor exactly 1; no cash spent. | source-verified |
| 365-day terminal state | No run executed in this audit; the engine has year-boundary clipping (`untilDay <= 365`) and active-only caps, so the design is repeatable, but profitability of the persona is not proven. | not verified |

## Arithmetic sketch (source-derived, not a run)

Per-acre cost 1,800-2,600 c. A single release can raise pest quality by at most `(1 - q) * (1 - 0.6)`, i.e. 40% of the pest gap for the strongest organism. With a crop value of roughly 100,000 c/ac in the published provisional pest-economics inputs (`PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE`) even a small quality gain is worth more than the release, so the mechanism looks favourable - but that value is a provisional constant and does not establish realized profit for any seed.

## What a run would need to prove

- A fixed seed (e.g. 1), current ruleset, "standard diversified farm", 365 days, comparing: (a) no releases, (b) timely releases on the settled guild, (c) mistimed releases, (d) doubled releases.
- Metrics: final cash, inventory, NAV, harvested bushels and grade per field, spray outlays avoided, and release outlays.
- A second season to check that winter-killed records do not block the cap.
