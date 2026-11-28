# Multi-year climate-regime farmer — audit index

**Lens:** catalog-backed wet/dry/heat/cool regimes and whiplash suppression shifting the season baseline across a 365-day run. **Verdict: regime state, catalog loading and daily application are live, but the named APIs are split and several advertised surfaces are stale — 8 findings (2 high, 4 medium, 2 low), none resolved since the prior audit.**

Re-run against current `src/` (working tree `b22a8a34`). Every claim was re-checked by direct source reads; findings that no longer reproduce would be listed in `findings-and-fixes.md` (there are none for this lens).

## Evidence legend

- `[source-verified]` — read directly from the cited current source file/symbol.
- `[runtime-probed]` — not used (no `bun` runner in this environment).
- `[committed-artifact]` — prior committed deliverable used only for before/after comparison.

## Stage map

| Stage | Status | One-line current result |
|---|---|---|
| 1 Orientation | Partial | `get_climate` publishes regime/history/definition but its description is stale (M4) |
| 2 Regime selection | Works | Year 0 is catalog-backed; whiplash-suppressed successors persist in state |
| 3 Persistence | Partial | Coherent sequence exists but the named `climateRegimeSequence` API is dead; heat/cool not whiplash-checked (H2, M3) |
| 4 Weather application | Works-with-gap | `weatherForRunDay` applies the regime daily; `weatherYear` is regime-blind (H1) |
| 5 Advanced tools | Partial | Read-only `get_climate` is exposed; no planning/regime-control tool (L8) |
| 6 Planning response | Partial | Regime affects crop planning via `growingSeasonShiftDays`, but `advanceStandDay` drops it (M6) |
| 7 Profit | Works-with-caveat | Regime is consequential through live weather and planning; dead APIs can drift the visible contract |

## Design docs consulted

`lat.md/weather.md#Weather and climate#Climate regimes` (37–41), `lat.md/catalog-domains.md#Registers and realism data` (15), `lat.md/information-programs.md#Advice and rumours` (9) and `#Information dating` (47), `lat.md/tool-domains.md#Registry groups`/`#Schema fallbacks`, `lat.md/tool-catalog.md#Info, compliance, and systems` (49), plus `README.md`.

## File index

- `stage-1-orientation.md`, `stage-2-regime-selection.md`, `stage-3-persistence.md`, `stage-4-weather-application.md`, `stage-5-advanced-tools.md`, `stage-6-planning-response.md`, `stage-7-profit.md`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes.
