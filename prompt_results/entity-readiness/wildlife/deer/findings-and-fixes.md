# Deer pressure — findings and fixes (re-verified 2026-11-28 at HEAD `b170effb`)

Scope: only `deer` and its controls. Every claim re-derived from current source at HEAD `b170effb` (prior pack: `b22a8a34`). Evidence labels `source-verified` unless stated. No dispatcher probe was run, so no runtime success is claimed. The earlier schema/enforcement/threshold/unit/all-zero findings are **resolved** and listed below.

| Critical | High | Medium | Low | Verdict-level |
|---:|---:|---:|---:|---:|
| 0 | 1 | 1 | 1 | 1 |

## WLD-deer-02 — High — OPEN — stale seasonal-pressure formula

- **Evidence (`source-verified`):** `wildlife.ts:216-222` computes `round(uniform(seed,'wildlife',clock.day,phase,index) × max(0, 1−|day−210|/150) × 100)/100` and returns 0 for non-host crops; the inline comment at `:218-219` explicitly rejects a 0.25 baseline. `lat.md/precision-agronomy.md:67-71` documents exactly this. The prompt's `0.25 + 0.75×max(0,1−|day−210|/150)` would fabricate out-of-season deer.
- **Fix:** Correct the prompt/derived docs to the stream-addressed triangular draw; do not change the engine.
- **Positive regression:** On a planted host field at day 210 the pressure equals the seeded draw rounded to 2 dp and is reproducible for a fixed seed.
- **Negative regression:** Outside the seasonal band (or on a non-host crop) the value is exactly 0 and `wildlifeObservation` publishes zeros.

## WLD-deer-01 — Medium — OPEN — stale damage cap

- **Evidence (`source-verified`):** `MAX_WILDLIFE_DAMAGE_SHARE = 0.18` at `wildlife.ts:147` (just under the 0.185 sum of per-species bands; `lat.md/precision-agronomy.md:71` agrees). The prompt's 0.4 is stale. `wildlifeFieldFactor:485` caps aggregate damage there.
- **Fix:** Update prompt/docs to 0.18, or recalibrate the constant with a documented per-species band change.
- **Positive regression:** Stacked unprotected pressure floors the field factor at 0.82.
- **Negative regression:** No single field factor below 0.82 is producible.

## WLD-deer-06 — Low — OPEN — observation caps are module constants, not state-derived

- **Evidence (`source-verified`):** `MAX_WILDLIFE_CONTROLS_PER_FIELD = 4` (`:132`), `MAX_WILDLIFE_OBSERVATIONS_PER_FIELD = 12` (`:135`), `WILDLIFE_OBSERVATION_MAX_AGE_DAYS = 30` (`:141`) are module constants; state contributes only age filtering (`:494-505`, `:717-721`).
- **Fix:** Reword the prompt from 'caps are state-derived' to 'module-bounded with state-age filtering'.
- **Positive regression:** An age-filtered record set never exceeds 12 records.
- **Negative regression:** A 13th fresh record returns `RECORD_CAP_EXCEEDED`.

## WLD-deer-05 — Verdict-level — economic viability not verifiable

- **Evidence:** No dispatcher probe, `bun test`, check chain or model provider was run; the whole-farm baseline is a `committed-artifact`, not a per-species margin. Source reads prove the damage math, payback gate and cash posting but not a 365-day path.
- **Fix:** With authorization, run a fixed-seed (seed 3) 365-day dispatcher season with and without fixes, recording control cost vs damage avoided and NAV; repeat a season for pressure/control persistence.
- **Positive regression:** A reproducible season shows a measurable deer-attributable damage/NAV delta and balanced postings.
- **Negative regression:** An identical seed diverges, or a guard bypass double-posts cash.

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| WLD-deer-02 | High | OPEN — prompt formula stale |
| WLD-deer-01 | Medium | OPEN — stale 0.4 cap |
| WLD-deer-06 | Low | OPEN — cap wording drift |
| WLD-deer-05 | Verdict-level | OPEN — no authorized probe |

## Previously reported, now resolved (do not re-raise)

| Prior ID | Prior claim | Current source | Evidence |
|---|---|---|---|
| WLD-deer-09 (High) | `enforcePayback` absent from both tool schemas; dispatcher cannot enforce | The tool now declares `inputSchema: schemaWithExtraArgs('install_wildlife_control','field_work',{ advisoryOnly:{type:'boolean'} })` at `tools/registry/wildlife.ts:111-117`; a declared schema bypasses the generated closed fallback (`tools/registry.ts:606-608`), so `advisoryOnly` passes validation | `source-verified` |
| WLD-deer-05 (High→resolved) | Payback advisory by default; handler never sets the flag | Handler passes `{ requireEconomicPayback: input['advisoryOnly'] !== true }` (`:130`) — enforcement is ON by default, `advisoryOnly:true` is the research opt-out; result carries `economicPaybackAdvisoryOnly` | `source-verified` |
| WLD-deer-03 (Medium) | Two divergent economic thresholds | `economicThresholdForSpecies:310-327` is the single authority used by both `wildlifeFieldFactor:480` and `wildlifeTreatmentDecision:367`; `WILDLIFE_LOSS_EXPOSURE_DAYS` removed | `source-verified` |
| WLD-deer-04 (Medium) | Per-acre benefit vs acre-scaled cost | `wildlifeTreatmentDecision` takes `acres` and returns `preventableLossCents`/`netBenefitCents` (`:375-388`); install passes `field.acres` (`:631`) and echoes totals (`:684-689`) | `source-verified` |
| WLD-deer-08 (Low) | All-zero scout opens the damage seam | `recordWildlifeObservation:725-730` returns unchanged state when the seam is absent and all values are zero | `source-verified` |

Additionally confirmed live: `wildlifeFieldFactor` feeds `agronomy.ts#fieldPestQuality:1153`; `WILDLIFE_CONTROLS` charges `field.acres × costCentsPerAcre` with 4-control cap and habituation (`wildlife.ts:89-129`, `:618-635`); `wildlifeAlerts` published at `observe-views.ts:2662`.
