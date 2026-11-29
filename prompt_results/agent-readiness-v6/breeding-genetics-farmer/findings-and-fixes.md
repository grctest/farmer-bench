# Findings and fixes — breeding and genetics farmer (current-source re-run, 2026-11-29)

Re-derived by direct reads of current source at commit `b170effb`. Each prior gap was reopened against its current symbol; prior text is retained only as **historical** leads. No fix was applied and no regression executed. Material claims are **source-verified** or **committed-artifact**; runtime is **not re-probed**.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| BG-16 | Low | 1,4 | `advancedReproductionAlerts` emits timed-AI due/overdue events without `enablingTool`, so the resolving tool is not named. | `src/farmbench/engine/advanced-reproduction.ts#advancedReproductionAlerts:431-457` (return shape `:431-436`, push at `:448-453`) | source-verified | Add `enablingTool:'manage_livestock'` plus an `action=breed method=ai`/`transfer_embryo` hint to each alert, validated by `validateRegisteredToolReference`. | An overdue protocol alert names the tool that resolves it. | The alert still carries only id/kind/message/severity (current behavior). |

## Re-statused prior findings

- **BG-14 — RESOLVED (source-verified + committed-artifact).** The prior High "no dedicated genetics NAV bucket / no counterfactual lane in `V6_PERSONA_LENSES`" no longer reproduces in its lane sub-claim. `src/farmbench/validity/persona-lanes.ts:41,56` declares `v6-genetics-index-selection-farmer`; `runner/lifecycle-drivers-environmental.ts:1746` spreads it into `V6_PERSONA_LENSES`; `runner/scenario-library.ts:847-853` runs it; `lat.md/v6-remediation.md:19-23` documents it. Caveat (not a finding): the lane is `proxy:true`, injects a fixed-value `CF-PERSONA-LOT`, runs only `end_phase`, and is 90 days (`persona-lanes.ts:20,131,146`); it does not settle an EPD premium. A partial sale-value path remains via `geneticsBookValueAdjustment`, but `scoreFarmRun` reads no EPD/inbreeding field.
- **BG-16 — STILL OPEN (source-verified).** Alert objects still carry only `id`/`kind`/`message`/`severity`; no `enablingTool` field.
- **BG-17 — RESOLVED (re-verified).** `sellLivestock` exists; prior 'absent' status is historical.
- **BG-07/15 — CLOSED (re-verified).** Donor stamp and hypothetical-candidate boundary are live.

## Now-fixed / re-verified items

- **BG-17 — RESOLVED (source-verified).** `sellLivestock` is present in `tools/livestock/registry-livestock.ts` as a private handler; the correct public surface is `manageLivestock`/`sellLivestockProduct` (`tools/livestock/registry-livestock-sales.ts`).
- **BG-07 — FIXED (source-verified).** `donorGeneticsStamp` (`engine/advanced-reproduction.ts:289`) stamps donor EPDs/inbreeding on embryo-transfer pregnancies and is called at `:358`.
- **BG-15 — FIXED (source-verified).** `ledgerBreedingCandidates` (`engine/livestock-genetics.ts:553`) is hypothetical-only; caller candidate overrides never mutate breeding state.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 1 |
