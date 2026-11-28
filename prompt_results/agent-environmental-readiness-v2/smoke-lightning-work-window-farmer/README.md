# Smoke/lightning work-window farmer — audit index

**Lens:** one consolidated smoke-and-lightning work window gating spray, harvest and outdoor crew work through a 365-day season. **Verdict: the consolidated window is live and seeded, but the gate is only half-wired — 7 findings (2 high, 3 medium, 2 low), none resolved since the prior audit.**

This is a re-run against current `src/` (working tree at commit `b22a8a34`). Every claim below was re-checked by direct source reads; stale findings that no longer reproduce are listed explicitly in `findings-and-fixes.md`.

## Evidence legend

- `[source-verified]` — read directly from the cited current source file and symbol.
- `[runtime-probed]` — would require executing a seeded run; **not used** (no `bun` runner in this environment).
- `[committed-artifact]` — prior committed deliverable used only as a before/after comparison, not as evidence of current behavior.

## Stage map

| Stage | Status | One-line current result |
|---|---|---|
| 1 Orientation | Works with gaps | Seeded window tool exists, but its `read` drops alert detail and the human-play read is seedless (L6, L7) |
| 2 Window computation | Works | Real per-day seeded smoke/lightning verdict, not a static label |
| 3 Smoke gating | Partial | Spray/harvest gated at creation; new outdoor/crew orders bypass it (H1); harvest verdict ignores trafficability (M5) |
| 4 Lightning gating | Works | Lightning closes spray/harvest/outdoor and holds paused orders; restart delay is advisory only (H2) |
| 5 Night advance | Works | Upcoming day cached, including year rollover; default-enabled by the climate system |
| 6 Scheduling response | Partial | Paused orders hold on smoke/lightning, but agronomic-window cancel precedes the hold and no timer consumes the delay (H2, M3) |
| 7 Profit | Works-with-caveat | Window is consequential for spray/harvest and held orders; crew work and restart timing are not |

## Design docs consulted

`lat.md/weather.md#Weather and climate#Work windows` (49–55), `lat.md/weather.md#Field weather` (19–24), `lat.md/cli-and-operations.md#Human play` (33), `lat.md/tool-domains.md#Registry groups` (9) and `#Schema fallbacks` (47), `lat.md/tool-catalog.md#Observation and memory` (9), plus `README.md`.

## File index

- `stage-1-orientation.md` — smoke/lightning values visible through tools and observation.
- `stage-2-window-computation.md` — per-day consolidated verdict from seeded flags.
- `stage-3-smoke-gating.md` — smoke index blocking spray, harvest and outdoor work.
- `stage-4-lightning-gating.md` — lightning probability closing the window.
- `stage-5-night-advance.md` — nightly cache refresh and year rollover.
- `stage-6-scheduling-response.md` — rescheduling paused work orders.
- `stage-7-profit.md` — whether the window changes a fixed-seed season.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and the resolved-items list.
