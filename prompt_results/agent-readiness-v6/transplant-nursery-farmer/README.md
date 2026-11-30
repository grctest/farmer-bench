# Plug-and-transplant nursery farmer — agent-readiness v6 audit (re-run)

## Renewal verdict (2026-11-30 current-source trace)

**Current verdict: Partially functional.** **Core gap:** planting hand-off live; frost-killed plug still establishes full-value crop (F102-01). **Still open:** F102-01 High; F102-02 Medium; F102-03 Low. **Resolved since prior audit:** planting hand-off, replantRecommended, TRANSPLANT_CROPS flower ids.

This renewal supersedes the dated verdict and open-issue summary below; the stage index and historical analysis are retained.



## Verdict

**Partially functional.** Batch creation, cell caps and the hand-off into a real planting work order are live, but weather only shaves a ≤2.5% establishment bonus (no batch health reaches stand population), alerts carry no enabling tool, and ids can be reused after consumption (F102-01/02/03). **Technical support:** partial — 1 High, 1 Medium, 1 Low; 2 prior items resolved. **Economic viability:** **Not verifiable** — no authorized fixed-seed run.

## Audit basis (recorded persona parameters)

- Source-only re-derivation from direct reads of `src/` and `lat.md/` at current HEAD `b170effb` (2026-11-28); prior folder authored at `b22a8a34`. Every finding/status re-opened at current HEAD.
- Seed `3`; ruleset `standard`; opening `default crop farm`; horizon `365 days (yearIndex 0)` — recorded parameters only; no season executed.
- No `bun test`, full check chain, live model, or dispatcher probe. Runtime behavior **not re-probed**.

## Evidence classes

**source-verified** = direct current-source reads. **committed-artifact** = `lat.md`/CHANGELOG (dated). **runtime-probed** = none. **historical** = earlier audit folders (leads only).

## Stage summary

| Stage | Technical status | Key evidence class | Finding |
|---|---|---|---|
| 1. Batch identity | Live batches/caps; reusable id, hidden nursery | source-verified | F102-03 |
| 2. Planting hand-off | Consumes batch into real work order | source-verified | none (recent fix) |
| 3. Weather survival | Bonus-only factor; no stand effect | source-verified | F102-01 |
| 4. Alerts/windows | Published 3-day lead but no enabling tool | source-verified | F102-02, F102-03 |
| 5. Economics | Repeatable; plug risk unpriced | source-verified | F102-01 |

## Open findings

- **F102-01 (High)** — `transplantWeatherFactor` scales only the ≤2.5% bonus; no health field reaches stand population, so a weather-killed plug establishes a full-value crop.
- **F102-02 (Medium)** — `transplantAlerts` and rejection data carry no `requires`/`enablingTool`.
- **F102-03 (Low)** — batch ids are `TRANS-${yearIndex}-${batches.length + 1}`, reusable after consumption; nursery refusal names no enabling tool.

## Now-fixed / resolved since prior audit (source-verified)

- Planting hand-off live: `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` consumes a real batch through `useTransplantBatch` and binds/queues resources (no direct-seed substitution).
- `replantRecommended` now counts as a failed stand at `registry-work-order-planting.ts:593-596` (recent change).
- `TRANSPLANT_CROPS` gained flower crops (catalog expansion, not a finding fix).

Full traces: `stage-1-batch-identity.md` … `stage-5-economics.md`, `findings-and-fixes.md`, `verification.md`.