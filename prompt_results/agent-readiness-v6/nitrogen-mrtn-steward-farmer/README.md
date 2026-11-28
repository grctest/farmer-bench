# Nitrogen-MRTN steward farmer — agent readiness v6 (source-only re-run)

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b22a8a34` (2026-11-28 01:32 UTC), by direct reads after commits `d65e9624` and `b22a8a34`. Prior v6 deliverables (2026-11-27 20:11) are **historical** leads only; every gap below was re-opened in current source.

**Frame (every artifact):** seed 1 (persona parameter; dispatcher run NOT executed) · rulesetId `standard` (default) · opening scenario: default/base opening state (not probed) · horizon 365 days (1460 ticks). Evidence: **source-verified**, **committed-artifact**; **historical** for prior text. No **runtime-probed** claim.

## Overall verdict: Partially functional

- **Technical support:** Partially functional. Soil-test, MRTN guidance, product-ordering, fertiliser/lime application, uptake/export and (where reachable) manure are source-supported with live callers and Night settlement. Two residual helper seams remain (V29-01, V29-03); the guidance tool was substantially improved in recent commits (V29-02 downgraded).
- **Economic viability:** Not verifiable from source alone. No fixed-seed 365-day nutrient-season probe was run; the committed reference year is unprofitable on seeds 1–3 (root README, committed-artifact) and does not prove this persona.

## Scope

Seven stages of prompt 29 §3: orientation, guidance, application, timing, uptake/export, manure overlap, profit. Tillage, pest control, irrigation hardware and marketing are excluded except where a nutrient decision changes them.

## Severity counts (current)

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 3 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Guidance | Partially functional | [stage-2-guidance.md](stage-2-guidance.md) |
| 3 | Application | Fully functional by source | [stage-3-application.md](stage-3-application.md) |
| 4 | Timing | Partially functional | [stage-4-timing.md](stage-4-timing.md) |
| 5 | Uptake and export | Fully functional by source | [stage-5-uptake-export.md](stage-5-uptake-export.md) |
| 6 | Manure overlap | Not verifiable (reachability-limited) | [stage-6-manure-overlap.md](stage-6-manure-overlap.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. **V29-01 (Medium)** — `nitrateCreditDecay` (`nutrient-timing.ts:126`) still has no production caller; whole-tree search finds only its definition.
2. **V29-02 (Low, downgraded from Medium)** — the MRTN read tool now applies the latest nitrate-test credit to the band bounds and reports manure/legume/OM credits as `appliedToBand:false` with `evidenceStatus:'provisional'` (`observe.ts:769-823`), but still does not emit the builder's final credited `rateLbNPerAcre`/`creditKinds`.
3. **V29-03 (Low)** — `SOYBEAN_NITROGEN_CREDIT_BAND`/`ALFALFA_NITROGEN_CREDIT_BANDS` (`nutrient-recommendations.ts:177,214`) remain dead metadata; live path uses point constants.

## Now-fixed / re-verified fixed items

- **V29-02 — SUBSTANTIALLY FIXED (re-verified).** Prior "publishes the raw band, not the credited rate" claim is no longer accurate: `observe.ts#get_corn_mrtn_n_rate_band` now subtracts the valid nitrate credit from band min/max (`:769-776,785-786`), reports `nitrateCredit`, `nitrogenCredits`, `adjustmentsApplied` and a `limitation` string, and marks unmodelled credits explicitly (`:810-823`). Downgraded Medium→Low residual; the read tool is correctly labelled provisional.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
