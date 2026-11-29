# Goose pressure — findings and fixes (re-verified 2026-11-28 at HEAD `b170effb`)

Scope: only `goose` and its controls. Every claim re-derived from current source at HEAD `b170effb` (prior pack: `b22a8a34`). `source-verified` unless stated. No dispatcher probe; no runtime success claimed. Earlier schema/enforcement/threshold/unit/all-zero findings are **resolved** below.

| Critical | High | Medium | Low | Verdict-level |
|---:|---:|---:|---:|---:|
| 0 | 1 | 1 | 2 | 1 |

## WLD-goose-02 — High — OPEN — stale seasonal-pressure formula

- **Evidence (`source-verified`):** `wildlife.ts:216-222` computes `round(uniform(seed,'wildlife',day,phase,index) × max(0,1−|day−120|/90) × 100)/100`, zero for non-host crops, with the comment at `:218-219` rejecting a 0.25 baseline (`lat.md/precision-agronomy.md:67-71` agrees). The prompt's `0.25+0.75×…` would fabricate out-of-season geese.
- **Fix:** Correct prompt/docs; do not change the engine.
- **Positive regression:** A planted host field at day 120 yields the seeded draw rounded to 2 dp, reproducible for a fixed seed.
- **Negative regression:** Outside the band (day ≥210) or on a non-host crop the value is 0 and the scout publishes zeros.

## WLD-goose-01 — Medium — OPEN — stale damage cap

- **Evidence (`source-verified`):** `MAX_WILDLIFE_DAMAGE_SHARE = 0.18` (`wildlife.ts:147`, sum of per-species bands 0.185); the prompt says 0.4.
- **Fix:** Update prompt/docs to 0.18 or recalibrate with a documented per-species change.
- **Positive regression:** Stacked unprotected pressure floors the factor at 0.82.
- **Negative regression:** No single field factor below 0.82 is producible.

## WLD-goose-07 — Low — OPEN — prompt active-days window stale

- **Evidence (`source-verified`):** `WILDLIFE_PROFILES.goose` has `vulnerableFromDay = 0`, `vulnerableToDay = 150` (`wildlife.ts:44-45`); the prompt claims 'active days 0–45'. `wildlifeVulnerableOnDay:447-458` uses these verbatim.
- **Fix:** Update prompt/docs to 0–150, or recalibrate the profile deliberately.
- **Positive regression:** Damage applies through day 150 inside the profile window.
- **Negative regression:** Day 151+ never applies goose damage even if a noisy sighting persists.

## WLD-goose-06 — Low — OPEN — observation caps are module constants

- **Evidence (`source-verified`):** 12 records (`:135`), 30-day max age (`:141`), 4 controls (`:132`) are module constants; only age filtering is state-derived (`:494-505`, `:717-721`).
- **Fix:** Reword prompt to 'module-bounded with state-age filtering'.
- **Positive regression:** Age-filtered records never exceed 12.
- **Negative regression:** A 13th fresh record returns `RECORD_CAP_EXCEEDED`.

## WLD-goose-05 — Verdict-level — economic viability not verifiable

- **Evidence:** No dispatcher probe, `bun test`, check chain or model provider was run; whole-farm baseline is a `committed-artifact`, not a per-species margin.
- **Fix:** With authorization, run a fixed-seed (seed 3) 365-day season before/after fixes, recording control cost vs damage avoided and NAV; repeat for pressure/control persistence.
- **Positive regression:** A reproducible season shows a measurable goose-attributable damage/NAV delta.
- **Negative regression:** An identical seed diverges, or a guard bypass double-posts cash.

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| WLD-goose-02 | High | OPEN — prompt formula stale |
| WLD-goose-01 | Medium | OPEN — stale 0.4 cap |
| WLD-goose-07 | Low | OPEN — prompt window 0–45 vs source 0–150 |
| WLD-goose-06 | Low | OPEN — cap wording drift |
| WLD-goose-05 | Verdict-level | OPEN — no authorized probe |

## Previously reported, now resolved (do not re-raise)

| Prior ID | Prior claim | Current source | Evidence |
|---|---|---|---|
| WLD-goose-09 (High) | `enforcePayback` absent from both schemas | Hand-written `schemaWithExtraArgs(...,{ advisoryOnly:{type:'boolean'} })` at `tools/registry/wildlife.ts:111-117`; declared schema bypasses generated fallback (`registry.ts:606-608`) | `source-verified` |
| WLD-goose-05 (High) | Payback advisory by default | Handler passes `{ requireEconomicPayback: input['advisoryOnly'] !== true }` (`:130`): enforcement ON by default | `source-verified` |
| WLD-goose-03 (Medium) | Two divergent thresholds | `economicThresholdForSpecies:310-327` shared by damage (`:480`) and decision (`:367`); `WILDLIFE_LOSS_EXPOSURE_DAYS` removed | `source-verified` |
| WLD-goose-04 (Medium) | Per-acre vs acre-scaled cost | `wildlifeTreatmentDecision` takes `acres` (`:375-388`); install passes `field.acres` (`:631`) and echoes totals | `source-verified` |
| WLD-goose-08 (Low) | All-zero scout opens seam | `recordWildlifeObservation:725-730` skips seam on all-zero values | `source-verified` |

Also live: `wildlifeFieldFactor` → `agronomy.ts#fieldPestQuality:1153`; goose controls `bird_netting` (3,400¢/0.7) and `repellent` (900¢/0.38) charge `field.acres × cost`; `wildlifeAlerts` published at `observe-views.ts:2662`.
