# Grain-bin dust-fire farmer — agentic readiness audit (v2, current-source re-run)

## Verdict

**Orientation, hard entry gating, recorded denials, real entry-triggered loss, spoilage and grade settlement are live; four gaps remain (2 Medium, 2 Low).** The key limitation persists: `binDustFireRisk` and `mycotoxinRiskIndex` are actionable scores, but hot humid grain alone never burns at Night — loss is applied only when the agent performs `bin_entry`. An agent that simply avoids entering a hot bin is never charged for the hazard. The prior smoke-damage-overwrite finding remains resolved.

Evidence labels: **source-verified** (current `src/` / `lat.md` reads), **runtime-probed** (read-only Node TS-strip mycotoxin probe this pass), **committed-artifact** (lens registration). No live provider; no files outside the assigned folder modified.

## Lens

Hot humid grain and bin dust-fire/mycotoxin risk only: do hot bins create real loss or only advisory scores? Out of scope: field agronomy, livestock and energy except where a bin-safety decision changes them.

## Design docs read first

`lat.md/environmental-systems.md`, `lat.md/crops.md`, `lat.md/compliance-trade.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, root `README.md`.

## Key source symbols (source-verified)

- `bin-entry.ts#binDustFireRisk` (`:143`), `#resolveBinEntrySafety` (`:56`, caller `crustedGrain` at `:91`), `#performBinEntry` (`:160-189`, persisted-lot temperature at `:187`), `#recordBinEntry` (`:270-358`, 10% value / 2% bushel / `smoke_damaged`), `#binSafetyStatus` (`:220-266`).
- `drying.ts#wetBinSpoilageBu` (`:202`), `#mycotoxinRiskIndex` (`:751`), `#MYCOTOXIN_RISK_COEFFICIENT` (`:687`, 0.02), documentation comment (`:683`), `#effectiveGradeForLot` (`:803`), `#binEntryAllowed` (`:1000`).
- `crop-quality.ts#grainGradeAfterDrying` (`:1837-1842`); `grade-discounts.ts:43` (`smoke_damaged: 0.35`).
- `runner/lifecycle-drivers-environmental.ts:975-981` registers a `lotLens('grain-bin-dust-fire-farmer', 'grain lot value', … 'US No. 1' vs 'smoke_damaged' …)`.

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Risk score](stage-2-risk-score.md) · 3. [Entry gating](stage-3-entry-gating.md) · 4. [Dust-fire loss](stage-4-dust-fire-loss.md) · 5. [Mycotoxin and spoilage](stage-5-mycotoxin-and-spoilage.md) · 6. [Settlement](stage-6-settlement.md) · 7. [Profit](stage-7-profit.md)

## Finding count: 4 (2 Medium, 2 Low); 1 prior item remains resolved

1. **Medium** — no spontaneous Night dust-fire event; loss only on `bin_entry` (`:270-358`).
2. **Medium** — mycotoxin onset doc/calibration mismatch (`:683`, `:687`; runtime-probed 24 h = 28.8, 36 h = 43.2, 42 h = 50.4, 48 h = 57.6).
3. **Low** — status view and settled entry can use different temperatures (`:220-266` vs `:187`).
4. **Low** — caller-controlled `crustedGrain` safety flag (`:91`).
- **Resolved:** smoke-damaged grade can be overwritten (`crop-quality.ts:1837-1842`, `drying.ts:803`).

Full ranking and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
