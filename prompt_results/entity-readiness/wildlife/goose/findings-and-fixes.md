# Findings and fixes — Goose pressure (renewed analysis, 2026-11-30 current-source trace)

Scope: only Goose pressure. Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 3 prior finding(s) resolved since the prior audit; 5 finding(s) remain open.

## Open findings

### WLD-goose-02 — High — High — High — OPEN — stale seasonal-pressure formula

- **Evidence (`source-verified`):** `wildlife.ts:216-222` computes `round(uniform(seed,'wildlife',day,phase,index) × max(0,1−|day−120|/90) × 100)/100`, zero for non-host crops, with the comment at `:218-219` rejecting a 0.25 baseline (`lat.md/precision-agronomy.md:67-71` agrees). The prompt's `0.25+0.75×…` would fabricate out-of-season geese.
- **Fix:** Correct prompt/docs; do not change the engine.
- **Positive regression:** A planted host field at day 120 yields the seeded draw rounded to 2 dp, reproducible for a fixed seed.
- **Negative regression:** Outside the band (day ≥210) or on a non-host crop the value is 0 and the scout publishes zeros.

### WLD-goose-01 — Medium — Medium — Medium — OPEN — stale damage cap

- **Evidence (`source-verified`):** `MAX_WILDLIFE_DAMAGE_SHARE = 0.18` (`wildlife.ts:147`, sum of per-species bands 0.185); the prompt says 0.4.
- **Fix:** Update prompt/docs to 0.18 or recalibrate with a documented per-species change.
- **Positive regression:** Stacked unprotected pressure floors the factor at 0.82.
- **Negative regression:** No single field factor below 0.82 is producible.

### WLD-goose-05 — Verdict-level — Verdict-level — Verdict-level — economic viability not verifiable

- **Evidence:** No dispatcher probe, `bun test`, check chain or model provider was run; whole-farm baseline is a `committed-artifact`, not a per-species margin.
- **Fix:** With authorization, run a fixed-seed (seed 3) 365-day season before/after fixes, recording control cost vs damage avoided and NAV; repeat for pressure/control persistence.
- **Positive regression:** A reproducible season shows a measurable goose-attributable damage/NAV delta.
- **Negative regression:** An identical seed diverges, or a guard bypass double-posts cash.

### WLD-goose-06 — Low — Low — Low — OPEN — observation caps are module constants

- **Evidence (`source-verified`):** 12 records (`:135`), 30-day max age (`:141`), 4 controls (`:132`) are module constants; only age filtering is state-derived (`:494-505`, `:717-721`).
- **Fix:** Reword prompt to 'module-bounded with state-age filtering'.
- **Positive regression:** Age-filtered records never exceed 12.
- **Negative regression:** A 13th fresh record returns `RECORD_CAP_EXCEEDED`.

### WLD-goose-07 — Low — Low — Low — OPEN — prompt active-days window stale

- **Evidence (`source-verified`):** `WILDLIFE_PROFILES.goose` has `vulnerableFromDay = 0`, `vulnerableToDay = 150` (`wildlife.ts:44-45`); the prompt claims 'active days 0–45'. `wildlifeVulnerableOnDay:447-458` uses these verbatim.
- **Fix:** Update prompt/docs to 0–150, or recalibrate the profile deliberately.
- **Positive regression:** Damage applies through day 150 inside the profile window.
- **Negative regression:** Day 151+ never applies goose damage even if a noisy sighting persists.

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| WLD-*-09 / WLD-*-05 (schema / payback enforcement) | previously reported | `install_wildlife_control` declares `advisoryOnly` (`tools/registry/wildlife.ts:111-117`) and passes `requireEconomicPayback: input["advisoryOnly"] !== true` (`:130`), so payback is enforced by default | source-verified |
| WLD-*-03 / WLD-*-04 (threshold / acre scaling) | previously reported | `economicThresholdForSpecies` (`wildlife.ts:310`) is the single authority; `wildlifeTreatmentDecision` (`:333`) reports acre-scaled `preventableLossCents`/`netBenefitCents` | source-verified |
| WLD-*-08 (all-zero scout) | previously reported | `recordWildlifeObservation` (`wildlife.ts:701`) returns unchanged state for an unseamed field with all-zero values | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| WLD-goose-01 | Medium | OPEN — Medium — Medium — OPEN — stale damage cap |
| WLD-goose-02 | High | OPEN — High — High — OPEN — stale seasonal-pressure formula |
| WLD-goose-05 | Verdict-level | OPEN — Verdict-level — Verdict-level — economic viability not verifiable |
| WLD-goose-06 | Low | OPEN — Low — Low — OPEN — observation caps are module constants |
| WLD-goose-07 | Low | OPEN — Low — Low — OPEN — prompt active-days window stale |

Verdict: **Partially functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.

