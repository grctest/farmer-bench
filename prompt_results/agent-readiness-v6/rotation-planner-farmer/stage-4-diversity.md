# Stage 4 — Diversity

Determine whether `rotationDiversityIndex` has a live caller and whether
diversity changes crop quality, yield, or only a readout. Test single-field
monoculture, multi-field diversity and zone diversity under the recorded
ruleset.

Baseline (declared, not executed): seed 1 · `realism_v1` · `standard` opening ·
365-day horizon. Evidence class: **source-verified**; no runtime probe.

## Trace

| Element | Source | Callers in `src/` | Effect on settlement | Evidence |
|---|---|---|---|---|
| `rotationDiversityIndex` | `field-history.ts:238` | `rotationDiversityAdvisory` only (one caller) | **None** — pure readout; `(distinct − 1) / max(1, seasons − 1)`, clamped 0..1; `undefined` for empty history unless `emptyValue` is given | `source-verified` |
| `rotationDiversityAdvisory` | `field-history.ts:259` | `src/_elysia/app/src/sessions/observation.ts:7591` (operator/dashboard projection) and the public barrels | Not on the provider `buildObservation` (grep of `observe.ts`/`observe-views.ts` finds no diversity field) | `source-verified` |
| `RefinedRotationQualityFactor` / pathogen / weed pressure | `crop-quality.ts:680,1820,1850` | Daily agronomy `managementQuality` (`agronomy.ts:2071,2321`) and the spatial grid mirror (`grid-tick.ts:989`) | The only diversity-adjacent pricing: a repeated crop/host group prices pathogen and weed pressure; **crop count as such** has no effect | `source-verified` |
| Zone diversity | `field-history.ts#zonedRotationPenaltyFactor` | agronomy daily quality (`agronomy.ts:2075`) | Acre-weighted zone acceptance penalty; no diversity term | `source-verified` |

## Answer to the three test questions

- **Single-field monoculture:** `rotationDiversityIndex` returns `0` for any
  single-crop series. It does not change yield or quality; only the repeated
  crop's pathogen/weed/interval pressure does.
- **Multi-field diversity:** nothing in `agronomy.ts`, `yield.ts`,
  `crop-completion*`, `harvest.ts` or `scoring.ts` reads `rotationDiversityIndex`
  or a field-count diversity term. Planting four different crops across four
  fields earns **no** bonus; planting the same crop on one field four years in
  row loses through the pressure channels only.
- **Zone diversity:** zones are independent series; no cross-zone or
  cross-field diversity signal exists. Only the acre-weighted zone penalty
  (`zonedRotationPenaltyFactor`) is live.

## Gate assessment

- **Exposed:** the function is exported (public barrel); the advisory is only
  on the dashboard projection, not the provider observation.
- **Reachable:** no tool exposes the index; a provider agent cannot read it.
- **Effective:** none on production, quality, grade or value — readout only
  (R-10).
- **Observable:** only to the operator dashboard; the rotation-planner persona
  cannot use it as a planning signal via tools.

**Stage verdict:** not functional as an economic rotation-planner capability —
diversity is a readout, and it is not on the agent's tool surface. No runtime
claim.


---

**Post-remediation status (2026-12-31):** findings in this stage were implemented and verified; see the Implementation status section of [findings-and-fixes.md](findings-and-fixes.md). The audit trace above is preserved as the pre-remediation snapshot.
