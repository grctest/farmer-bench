# Findings and fixes — breeding and genetics farmer

**Re-run metadata:** Re-derived by direct reads of current source at commit `b22a8a34` (2026-11-28). The prior v6 folder was committed at `265dcc16` (2026-11-27); every claimed gap was re-opened against current symbols. Prior text is retained only as **historical** lead material. No fix was applied during the audit; regression scenarios are **proposed, not executed**. Every claim is **source-verified** or **committed-artifact**; runtime behavior is **not re-probed**.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| BG-14 | High (design) | 7 | No dedicated genetics NAV bucket or counterfactual lane; `scoreFarmRun` reads no EPD/inbreeding field. A partial sale-value path exists via `geneticsBookValueAdjustment` (source-verified + committed-artifact). | src/farmbench/engine/scoring.ts#scoreFarmRun:968; src/farmbench/tools/livestock/registry-livestock-depth.ts:148,300; src/farmbench/runner/lifecycle-drivers-environmental.ts:1589 | committed-artifact + source-verified | Add a published index-selected vs random-mating counterfactual measuring realized cull/auction premium on a profitable seed; label unpriced multi-year gain `proxy:true` rather than inventing a NAV credit. | Index-selected arm earns a higher cull premium and terminal NAV within 365 days. | Both arms settle identically because EPDs never reach settlement (guards the existing auction seam). |
| BG-16 | Low | 1,4 | `advancedReproductionAlerts` emits timed-AI due/overdue events without `enablingTool`, so the resolving tool is not named (source-verified). | src/farmbench/engine/advanced-reproduction.ts#advancedReproductionAlerts:431-466 | source-verified | Add `enablingTool:'manage_livestock'` plus an `action=breed method=ai` (or `transfer_embryo`) hint to each alert, validated by `validateRegisteredToolReference`. | An overdue protocol alert names the tool that resolves it. | The alert still carries only id/message/severity (current behavior). |

## Re-statused prior findings

- BG-14 — STILL OPEN (source-verified + committed-artifact). No genetics field in `scoring.ts` and no lane in `lifecycle-drivers-environmental.ts:1589` after the 2026-11-28 commits.
- BG-16 — STILL OPEN (source-verified). Alert objects still carry only id/message/severity.
- BG-17 — RESOLVED (re-verified). Symbol exists; residual path/visibility note is documentation-only.
- BG-07/15 — CLOSED (re-verified). Donor stamp and hypothetical candidate boundary are live.

## Now-fixed / re-verified items

- **BG-17 — RESOLVED (re-verified, source-verified).** `sellLivestock` is present at `src/farmbench/tools/livestock/registry-livestock.ts:2151` and mapped as `sell` at `:2502`; the stale 'absent symbol' claim is false. It is a private handler, not a separate exported public registration, so the correct public surface remains `manageLivestock`/`sellLivestockProduct` (`registry-livestock-sales.ts:356`).
- **BG-07 — FIXED (re-verified, source-verified).** `donorGeneticsStamp` (`advanced-reproduction.ts:289`) stamps donor EPDs/inbreeding on embryo-transfer pregnancies and is called at `:358`.
- **BG-15 — FIXED (re-verified, source-verified).** `ledgerBreedingCandidates` (`livestock-genetics.ts:553`) is hypothetical-only; caller candidate overrides never mutate breeding state.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 0 |
| Low | 1 |
