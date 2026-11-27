# Findings and fixes — file-size modularization (analysis only)

Severity-ranked from a faithful reimplementation of the current file-size rule on 2026-11-27. No file was split, moved, created, deleted or re-exported; every fix is a proposal for a later, separately authorized pass.

| ID | Severity | Finding |
|---|---|---|
| G-01 | **Critical (gate)** | `bun run file-size` would fail: 2 NEW oversized files under `prompt_results/agent-extra-readiness/.../evidence/` (1,558 / 1,560 lines) are not covered by `AUDIT_OUTPUT_PREFIXES` in `scripts/check-file-length.ts:19-26`. |
| G-02 | High | `engine/observe-alerts.ts` 2,375 > baseline 2,374 and `engine/observe-views.ts` 3,467 > baseline 3,466 — two source files grew one line past their ratchets. |
| G-03 | High | `engine/observe-views.ts` (3,467) is the largest source module and already exposes natural slice boundaries (`buildSalesObservationSlices` :601, `buildObservationTail` :2727). |
| G-04 | Medium | `tools/registry/machinery.ts` (3,119) bundles contractor/auction/configure/repair handlers although 97 sibling per-group registry files already exist. |
| G-05 | Medium | `engine/crop-completion.ts` (2,823) mixes completion kinds; `applyHarvestCompletion` (:1438) is a self-contained 1,193-line contract. |
| G-06 | Info | Graph gates (`bun run orphans/unused-exports/cycles/arch`) could not be run; the planned splits are constrained by their documented rules but unverified at runtime. |

## G-01 — Critical (gate) — audit evidence counted as source

**Evidence.** `scripts/check-file-length.ts:19-26` lists prefixes `agent-readiness/`, `agent-readiness-v2/`, `agent-readiness-v3/`, `agent-sales-readiness/`, `agent-environmental-readiness/`, `agent-extra-readiness/`, `testing-readiness/` — but the files live at `prompt_results/agent-extra-readiness/...`, so the prefix does not match. Reimplementation finds `probe-seed1.json` (1,558) and `probe-seed1.raw.txt` (1,560) as new oversized paths.

**Fix (proposed).** Extend `AUDIT_OUTPUT_PREFIXES` to include `prompt_results/...` variants (e.g. `prompt_results/agent-extra-readiness/`). Do not delete or truncate other agents' audit artifacts; do not raise `MAX_LINES`.

## G-02 — High — two source files past baseline

**Evidence.** `scripts/file-size-baseline.json` records `observe-alerts.ts: 2374` and `observe-views.ts: 3466`; current files are 2,375 and 3,467.

**Fix (proposed).** Remove one line of non-essential in-body comment/blank space from each file (no behavior or key-order change), or deliberately rebaseline after the G-03 split shrinks `observe-views.ts`. Do not loosen the 1,500-line cap.

## G-03 — High — observe-views split

**Evidence.** `engine/observe-views.ts` is 3,467 lines; `buildSalesObservationSlices` at :601 and `buildObservationTail` at :2727 are distinct blocks with their own derivation order. `lat.md/architecture.md:15` notes observation reads already-settled state and engine must not import it.

**Fix (proposed).** Split into `engine/observe-views/sales.ts`, `/weather.ts`, `/tail.ts`, keeping the parent as the assembly entry point with re-exports; see [step-3-planned-split-map.md](step-3-planned-split-map.md). Preserve conditional spreads and `compareCodeUnits` ordering.

## G-04 / G-05 — Medium — registry and completion splits

**Evidence.** 97 per-group files under `tools/registry/`; `tools/registry/machinery.ts:2012` `hire_contractor` invoke is 1,039 lines. `engine/crop-completion.ts#applyHarvestCompletion` is 1,193 lines with a `stones.damage` draw at :2448 and three ordered postings at :2462/:2494/:2515.

**Fix (proposed).** Per-group machinery modules and `crop-completion-harvest.ts` with re-exports; keep tool schemas, registry ordering, draw address and posting order unchanged.

## G-06 — Info — graph gates not runnable here

**Evidence.** `bun` missing; `tsc --noEmit` and `lat check` passed but enforce neither cycles nor architecture direction nor orphan modules. `scripts/check-architecture.ts:18-19` documents known upward edges owned by other refactors.

**Fix (proposed).** Run the gate order in [step-5-keep-gates-green.md](step-5-keep-gates-green.md) after implementation; add no new upward edge and place shared primitives in existing leaf modules.

## Blockers

- **B-01:** `bun` not installed → all `bun run` gates and CLI probes not executed. No runtime probe claimed.
- **B-02:** no repository file was edited; the two oversized audit files belong to disjoint folders and were left untouched.
