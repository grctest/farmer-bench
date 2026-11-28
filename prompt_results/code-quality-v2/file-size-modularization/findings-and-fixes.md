# Findings and fixes — file-size modularization (analysis only)

Severity-ranked from a faithful reimplementation of the current file-size rule on 2026-11-28. No file was split, moved, created, deleted or re-exported; every fix is a proposal for a later, separately authorized pass.

| ID | Severity | Status | Finding |
|---|---|---|---|
| G-01 | Critical (gate) | **RESOLVED** | Audit evidence is no longer counted as source; `prompt_results/` is excluded. |
| G-02 | Critical (gate) | Re-framed | 12 baselined source files grew past their baselines (was 2 files 1 line past baseline). |
| G-03 | High | Open | `observe-views.ts` 3521 lines; natural sales/weather/tail slice seams exist. |
| G-04 | Medium | Open | `registry/machinery.ts` 3164 lines bundles four handler groups. |
| G-05 | Medium | Open | `crop-completion.ts` 2823 lines mixes completion kinds; harvest is a 1193-line contract. |
| G-06 | Info | Open | Graph gates not runnable here; pre-existing 71-module cycle recorded. |

## Previously reported, now fixed

- **G-01** — `scripts/check-file-length.ts:24` now includes `'prompt_results/'` in `AUDIT_OUTPUT_PREFIXES`; the two oversized evidence files under `prompt_results/agent-extra-readiness/.../evidence/` are excluded. Does not reproduce. [source-verified]
- **G-02 (original pair)** — the exact 2375>2374 / 3467>3466 overages were rebaselined; the gate is now red for a different, larger set of grown files. [source-verified / committed-artifact]

## G-02 — Critical (gate) — stale baselines

**Evidence [runtime-probed (reimplementation) / committed-artifact].** `scripts/file-size-baseline.json` pins e.g. `observe-views.ts: 3467`, `machinery.ts: 3119`, `observe.ts: 2805`; current sizes are 3521, 3164, 2874. 12 tracked source files exceed baseline.

**Fix (proposed).** Split per G-03…G-05, then deliberately rebaseline; do not delete audit artifacts or loosen the cap.

## G-03 — High — observe-views split

**Evidence [source-verified].** `engine/observe-views.ts` 3521 lines; `buildSalesObservationSlices` at `:601`, `buildObservationTail` at `:2727`.

**Fix (proposed).** Split into `observe-views/sales.ts`, `/weather.ts`, `/tail.ts` with parent re-exports; preserve conditional spreads and `compareCodeUnits` ordering.

## G-04 / G-05 — Medium

**Evidence [source-verified].** 97 per-group registry files; `registry/machinery.ts:2024` `hire_contractor` invoke is 1072 lines. `crop-completion.ts#applyHarvestCompletion` (`:1438`, 1193 lines) has a `stones.damage` draw at `:2448` and three ordered postings.

**Fix (proposed).** Per-group machinery modules and `crop-completion-harvest.ts` with re-exports; keep schema/registry order, draw address and posting order.

## G-06 — Info

**Evidence [runtime-probed / committed-artifact].** `bun` absent; `lat.md/code-quality-improvements.md:33` records a 71-module `cycles` failure. **Fix:** run the gate order in [step-5-keep-gates-green.md](step-5-keep-gates-green.md) after implementation; add no new upward edge.
