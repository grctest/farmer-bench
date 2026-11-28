# Plug-and-transplant nursery farmer — agent-readiness v6 audit (re-run)

## Verdict

**Partially functional.** Batch creation, unique-in-window ids and the hand-off into a real planting work order are live, but weather only shaves a ≤2.5% establishment bonus (no batch health reaches stand population), alerts carry no enabling tool, and ids can be reused after consumption (F102-01/02/03). **Technical support:** partial (1 High, 1 Medium, 1 Low). **Economic viability:** **Not verifiable** — no authorized fixed-seed run.

## Audit basis (recorded persona parameters)

- Source-only re-derivation on 2026-11-28, HEAD `b22a8a34`.
- Seed `3`; ruleset `standard`; opening `default crop farm`; horizon `365 days (yearIndex 0)`.
- No `bun test`, full check chain, live model, or dispatcher probe. Runtime behavior **not re-probed**.

## Evidence classes

**source-verified** = direct current-source reads (all findings). **committed-artifact** = `lat.md`/CHANGELOG, dated. **runtime-probed** = none. **historical** = earlier audit folders (leads only).

## Stage summary

| Stage | Technical status | Key evidence class | Finding |
|---|---|---|---|
| 1. Batch identity | Live batches/caps; reusable id | source-verified | F102-03 |
| 2. Planting hand-off | Consumes batch into real work order | source-verified | none (recent fix) |
| 3. Weather survival | Bonus-only factor; no stand effect | source-verified | F102-01 |
| 4. Alerts/windows | Published but no enabling tool | source-verified | F102-02, F102-03 |
| 5. Economics | Repeatable; plug risk unpriced | source-verified | F102-01 |

## Now-fixed / resolved since prior audit

- Planting hand-off is wired: `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` consumes a real batch through `useTransplantBatch` and binds/queues resources (source-verified).
- Recent hand-off guard: `replantRecommended` now also counts as a failed stand (`registry-work-order-planting.ts:593-596`, commit `d65e9624`) — source-verified.
- `TRANSPLANT_CROPS` gained two flower crops (`cut_flowers`, `sunflower_flowers`) in commit `d65e9624` — catalog expansion, not a finding fix.

Full traces: `stage-1-batch-identity.md` … `stage-5-economics.md`, `findings-and-fixes.md`, `verification.md`.
