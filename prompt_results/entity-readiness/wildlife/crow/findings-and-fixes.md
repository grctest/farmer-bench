# Crow pressure — findings and fixes (re-verified 2026-11-28 at HEAD `b170effb`)

Scope: only `crow` and its controls. Every claim re-derived from current source at HEAD `b170effb` (prior pack: `b22a8a34`). `source-verified` unless stated. No dispatcher probe; no runtime success claimed. Earlier schema/enforcement/threshold/unit/all-zero findings are **resolved** below.

| Critical | High | Medium | Low | Verdict-level |
|---:|---:|---:|---:|---:|
| 0 | 1 | 1 | 2 | 1 |

## WLD-crow-02 — High — OPEN — stale seasonal-pressure formula

- **Evidence (`source-verified`):** `wildlife.ts:216-222` = `round(uniform(seed,'wildlife',day,phase,index) × max(0,1−|day−200|/100) × 100)/100`; host gating at `:212-215`; comment at `:218-219` rejects a 0.25 baseline (`lat.md/precision-agronomy.md:67-71` agrees). The prompt's `0.25+0.75×…` would fabricate out-of-season crows.
- **Fix:** Correct prompt/docs; do not change the engine.
- **Positive regression:** A planted host field at day 200 yields the seeded draw rounded to 2 dp.
- **Negative regression:** Outside the band or on a non-host crop the species value is 0 and the scout publishes zeros.

## WLD-crow-01 — Medium — OPEN — stale damage cap

- **Evidence (`source-verified`):** `MAX_WILDLIFE_DAMAGE_SHARE = 0.18` (`wildlife.ts:147`, per-species sum 0.185); the prompt says 0.4.
- **Fix:** Update prompt/docs to 0.18 or recalibrate with a documented per-species change.
- **Positive regression:** Stacked pressure floors the factor at 0.82.
- **Negative regression:** No factor below 0.82 is producible.

## WLD-crow-07 — Low — OPEN — prompt active-days window stale

- **Evidence (`source-verified`):** `WILDLIFE_PROFILES.crow` has `vulnerableFromDay = 40`, `vulnerableToDay = 260` (`wildlife.ts:54-55`); the prompt claims 'active days 40–140'. `wildlifeVulnerableOnDay:447-458` uses these verbatim.
- **Fix:** Update prompt/docs to 40–260, or recalibrate deliberately.
- **Positive regression:** Damage applies through day 260 inside the window.
- **Negative regression:** Day 261+ never applies crow damage even with a persistent noisy sighting.

## WLD-crow-06 — Low — OPEN — observation caps are module constants

- **Evidence (`source-verified`):** 12 records (`:135`), 30-day max age (`:141`), 4 controls (`:132`) are module constants; only age filtering is state-derived (`:494-505`, `:717-721`).
- **Fix:** Reword prompt to 'module-bounded with state-age filtering'.
- **Positive regression:** Age-filtered records never exceed 12.
- **Negative regression:** A 13th fresh record returns `RECORD_CAP_EXCEEDED`.

## WLD-crow-05 — Verdict-level — economic viability not verifiable

- **Evidence:** No dispatcher probe, `bun test`, check chain or model provider was run; whole-farm baseline is a `committed-artifact`, not a per-species margin.
- **Fix:** With authorization, run a fixed-seed (seed 3) 365-day season before/after fixes, recording control cost vs damage avoided and NAV; repeat for persistence.
- **Positive regression:** A reproducible season shows a measurable crow-attributable damage/NAV delta.
- **Negative regression:** An identical seed diverges, or a guard bypass double-posts cash.

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| WLD-crow-02 | High | OPEN — prompt formula stale |
| WLD-crow-01 | Medium | OPEN — stale 0.4 cap |
| WLD-crow-07 | Low | OPEN — prompt window 40–140 vs source 40–260 |
| WLD-crow-06 | Low | OPEN — cap wording drift |
| WLD-crow-05 | Verdict-level | OPEN — no authorized probe |

## Previously reported, now resolved (do not re-raise)

| Prior ID | Prior claim | Current source | Evidence |
|---|---|---|---|
| WLD-crow-09 (High) | `enforcePayback` absent from both schemas | Hand-written `schemaWithExtraArgs(...,{ advisoryOnly:{type:'boolean'} })` at `tools/registry/wildlife.ts:111-117`; declared schema bypasses generated fallback (`registry.ts:606-608`) | `source-verified` |
| WLD-crow-05 (High) | Payback advisory by default | Handler passes `{ requireEconomicPayback: input['advisoryOnly'] !== true }` (`:130`): enforcement ON by default | `source-verified` |
| WLD-crow-03 (Medium) | Two divergent thresholds | `economicThresholdForSpecies:310-327` shared by damage (`:480`) and decision (`:367`) | `source-verified` |
| WLD-crow-04 (Medium) | Per-acre vs acre-scaled cost | `wildlifeTreatmentDecision` takes `acres` (`:375-388`); install passes `field.acres` (`:631`) and echoes totals | `source-verified` |
| WLD-crow-08 (Low) | All-zero scout opens seam | `recordWildlifeObservation:725-730` skips seam on all-zero values | `source-verified` |

Also live: `wildlifeFieldFactor` → `agronomy.ts#fieldPestQuality:1153`; crow control `bird_netting` (3,400¢/0.7) charges `field.acres × cost`; `wildlifeAlerts` published at `observe-views.ts:2662`.
