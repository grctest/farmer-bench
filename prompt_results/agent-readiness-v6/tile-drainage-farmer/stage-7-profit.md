# Stage 7 - Profit

Compare tiled, neglected, blocked-outlet, and repaired fields through workable days, yield, crop sale gates, maintenance/repair cash, capital value, and NAV.

Verdict: **Not established** (source-verified economics only; no run).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Capital out | Install: acres x 95,000 c/ac posted to `structures` (`src/farmbench/tools/registry/field-work.ts:1450-1478`); the asset remains in NAV at its book value. | source-verified |
| Maintenance out | Annual 250 c/ac tile + 1,200 c/ac x waterway fraction posted to `utilities` on day 1 by the Night automation (`src/farmbench/engine/tile-drainage.ts:676-690`; `automation.ts:348-370`). | source-verified |
| Repair out | 8% of install cost per blowout, posted to `structures` (`infrastructure.ts:1030-1044`; `crop-interventions.ts:190-209`) - capitalized, so NAV is unchanged and profit never absorbs it (D-01). | source-verified |
| Yield in | Trafficability, waterlogging quality and nitrogen retention (`stage 6`). | source-verified |
| Sale gates | No drainage-specific gate; standard sale chain. | source-verified |
| Blocked outlet | Coefficient x 0.25 (`tile-drainage.ts:196`), raising blowout probability (`:485-513`). | source-verified |
| Repeat cycles | Install once; repair repeatedly; maintenance annual. | source-verified |
| Terminal 365-day state | No run executed. | not verified |

## Sketch (source-derived, not a run)

Install cost 95,000 c/ac is steep against a provisional crop value of 100,000 c/ac; the drainage benefit is bounded by a waterlogging factor improvement of at most the stress curve and by earlier working days. Payback over one season is plausible only on frequently saturated ground with a high-value crop; the annual maintenance (250 c/ac) is small. These are model constants, not validated returns.

## What a run would need

Seed 1, current ruleset, "standard diversified farm", 365 days, four fields matched by soil: (a) untiled, (b) tiled + free outlet, (c) tiled + controlled outlet, (d) tiled + blocked outlet + one storm blowout left unrepaired, (e) repaired. Metrics: workable days (trafficable ticks with a queued operation), planted/harvested acres, yield and grade, cash, NAV, maintenance and repair outlays.
