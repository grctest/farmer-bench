# Weather-damage-to-panels farmer — agent readiness (renewed analysis, 2026-11-30 current-source trace)

Verdict: **storm/flood structure writes and NAV write-downs remain canonical and extremes are default-enabled. 5 findings remain (1 High, 1 Medium-High, 2 Medium, 1 Low): 1-day proxy, hail swath missing panels, fire bypassing canonical write, no calibrated structure band, no effective-capacity readout.**

Scope: survival of hail, derecho and blizzard without losing panel/building value. The agent tracks calibrated extremes, assesses swaths and structure damage, and protects or repairs assets; crop agronomy, livestock and energy pricing are out of scope except where a structure decision changes them. Fixed seed, public tools, no live provider.

Evidence key: **[S]** source-verified, **[R]** runtime-probed, **[C]** committed-artifact.

## Design intent (docs read this pass)

- `lat.md/weather.md#Field weather` — calibrated extremes, hail swaths, drift; `lat.md/enterprise-economics.md#Diversified enterprises` — energy structures as NAV assets; `lat.md/events-markets.md#Events` — event registration and calibrated packs; `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — structure/event tools and fallbacks.

## Stage index

| # | Stage | Verdict | Doc |
|---|-------|---------|-----|
| 1 | Orientation | Works | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Extreme signal | Works | [stage-2-extreme-signal.md](stage-2-extreme-signal.md) |
| 3 | Hail swath | Crops only (`F-02`) | [stage-3-hail-swath.md](stage-3-hail-swath.md) |
| 4 | Event registration | Partial (`F-03`) | [stage-4-event-registration.md](stage-4-event-registration.md) |
| 5 | Structure entry | Works with gap (`F-05`) | [stage-5-structure-entry.md](stage-5-structure-entry.md) |
| 6 | NAV haircut | Works | [stage-6-nav-haircut.md](stage-6-nav-haircut.md) |
| 7 | Profit | Unproven (`F-01`) | [stage-7-profit.md](stage-7-profit.md) |

## Headline findings

1. **High `F-01`** — committed panel lens is a 1-day power proxy, not a storm/structure season.
2. **Medium-High `F-02`** — calibrated hail swath damages crops but not the field's panels; events damage all structures event-wide.
3. **Medium `F-03`** — fire structure damage bypasses the canonical resale-basis write used by storm/flood.

Full list and fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Now fixed / no longer reproducing

None. All five prior findings still reproduce in current source (line numbers and moved paths updated).
