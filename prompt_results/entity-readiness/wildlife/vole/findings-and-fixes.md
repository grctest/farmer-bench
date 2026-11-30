# Findings and fixes — Vole pressure (renewed analysis, 2026-11-30 current-source trace)

Scope: only Vole pressure. Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 3 prior finding(s) resolved since the prior audit; 4 finding(s) remain open.

## Open findings

### WLD-vole-02 — High — High — High — OPEN — seasonal-pressure formula is stale in the prompt

**Current source:** `wildlife.ts:197-224` computes `values[id] = round(uniform(seed,'wildlife',day,phase,index) × seasonal × 100)/100` with `seasonal = max(0, 1 − |day − peakDay|/spreadDays)` (`:220`). A comment at `:218-219` explicitly rejects a 0.25 baseline; `lat.md/precision-agronomy.md:69-71` documents the same triangular band "with no out-of-season baseline". The prompt's `0.25 + 0.75×…` form is not implemented anywhere.
**Fix:** correct the prompt text (and any derived cheat sheets) to the triangular-band form; do not change the engine.
**Positive regression:** fixed-seed planted host field at day 30 yields the seeded draw rounded to 2 dp.
**Negative regression:** day ≥150 or non-host crop yields exactly 0, matching the design doc.

### WLD-vole-01 — Medium — Medium — Medium — OPEN — stale damage cap

**Current source:** `MAX_WILDLIFE_DAMAGE_SHARE = 0.18` (`wildlife.ts:147`), justified at `:143-146` as just under the 0.185 sum of per-species bands; `lat.md/precision-agronomy.md:71` publishes 0.18. The prompt says 0.4.
**Fix:** update the prompt to 0.18 (or recalibrate per-species damage with a documented change).
**Positive regression:** stacked pressure floors the factor at 0.82.
**Negative regression:** no factor below 0.82 is producible from the published bands.

### WLD-vole-06 — Low — Low — Low — OPEN — observation caps are module constants, not state-derived

**Current source:** `MAX_WILDLIFE_CONTROLS_PER_FIELD = 4` (`:132`), `MAX_WILDLIFE_OBSERVATIONS_PER_FIELD = 12` (`:135`), `WILDLIFE_OBSERVATION_MAX_AGE_DAYS = 30` (`:141`) are module constants; state contributes only the clock-based age filter (`:489-505`, `:717-724`).
**Fix:** reword the prompt to "module-bounded with state age filtering".
**Positive regression:** age-filtered observations never exceed 12.
**Negative regression:** a 13th fresh scouting record returns `RECORD_CAP_EXCEEDED`.

### WLD-vole-10 — Low — Low — Low — OPEN — display-name drift

**Current source:** `WILDLIFE_PROFILES.vole.name` is `'Voles'` (`wildlife.ts:60`), not the prompt's `'Vole'`. Numeric identity (peak 30, spread 120, window 0–365, 0.05/animal-day) matches.
**Fix:** align the prompt's display label with the catalog.
**Positive regression:** observation/alerts print the catalog name for the species.
**Negative regression:** no hidden alias maps `Vole` to a different profile.

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| WLD-*-09 / WLD-*-05 (schema / payback enforcement) | previously reported | `install_wildlife_control` declares `advisoryOnly` (`tools/registry/wildlife.ts:111-117`) and passes `requireEconomicPayback: input["advisoryOnly"] !== true` (`:130`), so payback is enforced by default | source-verified |
| WLD-*-03 / WLD-*-04 (threshold / acre scaling) | previously reported | `economicThresholdForSpecies` (`wildlife.ts:310`) is the single authority; `wildlifeTreatmentDecision` (`:333`) reports acre-scaled `preventableLossCents`/`netBenefitCents` | source-verified |
| WLD-*-08 (all-zero scout) | previously reported | `recordWildlifeObservation` (`wildlife.ts:701`) returns unchanged state for an unseamed field with all-zero values | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| WLD-vole-01 | Medium | OPEN — Medium — Medium — OPEN — stale damage cap |
| WLD-vole-02 | High | OPEN — High — High — OPEN — seasonal-pressure formula is stale in the prompt |
| WLD-vole-06 | Low | OPEN — Low — Low — OPEN — observation caps are module constants, not state-derived |
| WLD-vole-10 | Low | OPEN — Low — Low — OPEN — display-name drift |

Verdict: **Partially functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.

