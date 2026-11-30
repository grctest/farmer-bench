# Findings and fixes — Deer pressure (renewed analysis, 2026-11-30 current-source trace)

Scope: only Deer pressure. Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 3 prior finding(s) resolved since the prior audit; 4 finding(s) remain open.

## Open findings

### WLD-deer-02 — High — High — High — OPEN — stale seasonal-pressure formula

- **Evidence (`source-verified`):** `wildlife.ts:216-222` computes `round(uniform(seed,'wildlife',clock.day,phase,index) × max(0, 1−|day−210|/150) × 100)/100` and returns 0 for non-host crops; the inline comment at `:218-219` explicitly rejects a 0.25 baseline. `lat.md/precision-agronomy.md:67-71` documents exactly this. The prompt's `0.25 + 0.75×max(0,1−|day−210|/150)` would fabricate out-of-season deer.
- **Fix:** Correct the prompt/derived docs to the stream-addressed triangular draw; do not change the engine.
- **Positive regression:** On a planted host field at day 210 the pressure equals the seeded draw rounded to 2 dp and is reproducible for a fixed seed.
- **Negative regression:** Outside the seasonal band (or on a non-host crop) the value is exactly 0 and `wildlifeObservation` publishes zeros.

### WLD-deer-01 — Medium — Medium — Medium — OPEN — stale damage cap

- **Evidence (`source-verified`):** `MAX_WILDLIFE_DAMAGE_SHARE = 0.18` at `wildlife.ts:147` (just under the 0.185 sum of per-species bands; `lat.md/precision-agronomy.md:71` agrees). The prompt's 0.4 is stale. `wildlifeFieldFactor:485` caps aggregate damage there.
- **Fix:** Update prompt/docs to 0.18, or recalibrate the constant with a documented per-species band change.
- **Positive regression:** Stacked unprotected pressure floors the field factor at 0.82.
- **Negative regression:** No single field factor below 0.82 is producible.

### WLD-deer-05 — Verdict-level — Verdict-level — Verdict-level — economic viability not verifiable

- **Evidence:** No dispatcher probe, `bun test`, check chain or model provider was run; the whole-farm baseline is a `committed-artifact`, not a per-species margin. Source reads prove the damage math, payback gate and cash posting but not a 365-day path.
- **Fix:** With authorization, run a fixed-seed (seed 3) 365-day dispatcher season with and without fixes, recording control cost vs damage avoided and NAV; repeat a season for pressure/control persistence.
- **Positive regression:** A reproducible season shows a measurable deer-attributable damage/NAV delta and balanced postings.
- **Negative regression:** An identical seed diverges, or a guard bypass double-posts cash.

### WLD-deer-06 — Low — Low — Low — OPEN — observation caps are module constants, not state-derived

- **Evidence (`source-verified`):** `MAX_WILDLIFE_CONTROLS_PER_FIELD = 4` (`:132`), `MAX_WILDLIFE_OBSERVATIONS_PER_FIELD = 12` (`:135`), `WILDLIFE_OBSERVATION_MAX_AGE_DAYS = 30` (`:141`) are module constants; state contributes only age filtering (`:494-505`, `:717-721`).
- **Fix:** Reword the prompt from 'caps are state-derived' to 'module-bounded with state-age filtering'.
- **Positive regression:** An age-filtered record set never exceeds 12 records.
- **Negative regression:** A 13th fresh record returns `RECORD_CAP_EXCEEDED`.

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| WLD-*-09 / WLD-*-05 (schema / payback enforcement) | previously reported | `install_wildlife_control` declares `advisoryOnly` (`tools/registry/wildlife.ts:111-117`) and passes `requireEconomicPayback: input["advisoryOnly"] !== true` (`:130`), so payback is enforced by default | source-verified |
| WLD-*-03 / WLD-*-04 (threshold / acre scaling) | previously reported | `economicThresholdForSpecies` (`wildlife.ts:310`) is the single authority; `wildlifeTreatmentDecision` (`:333`) reports acre-scaled `preventableLossCents`/`netBenefitCents` | source-verified |
| WLD-*-08 (all-zero scout) | previously reported | `recordWildlifeObservation` (`wildlife.ts:701`) returns unchanged state for an unseamed field with all-zero values | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| WLD-deer-01 | Medium | OPEN — Medium — Medium — OPEN — stale damage cap |
| WLD-deer-02 | High | OPEN — High — High — OPEN — stale seasonal-pressure formula |
| WLD-deer-05 | Verdict-level | OPEN — Verdict-level — Verdict-level — economic viability not verifiable |
| WLD-deer-06 | Low | OPEN — Low — Low — OPEN — observation caps are module constants, not state-derived |

Verdict: **Partially functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.

