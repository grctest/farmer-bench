# Findings and fixes — worker-safety and PPE farmer (current-source re-run, 2026-11-29)

Re-derived by direct reads of current source at commit `b170effb`. Each prior gap was reopened against its current symbol; prior text is retained only as **historical** leads. No fix was applied and no regression executed. Material claims are **source-verified** or **committed-artifact**; runtime is **not re-probed**.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| WSP-7 | Low | 1,7 | No safety/PPE entry in the opportunity catalog, so no enabling opportunity points the agent at certification or PPE levers. | `src/farmbench/engine/profit-opportunities.ts` (only `sell_certified_produce` at `:376,:574,:757`); `engine/observe-alerts.ts#noticeEnablingTool` | source-verified | Add an opportunity whose prerequisites are an uncertified operator or zero PPE stock, naming `train_worker`/`buy_ppe` with a state-derived relevance score. | Observation lists a safety opportunity before a known high-heat window. | The opportunity slice never mentions safety even with zero PPE stock. |

## Re-statused prior findings

- **WSP-5 — RESOLVED (source-verified + committed-artifact).** The prior High "no fixed-seed lane prices injury prevention / no safety/PPE entry in `V6_PERSONA_LENSES`" no longer reproduces. `src/farmbench/validity/persona-lanes.ts:41,77` declares `v6-worker-safety-ppe-farmer`; `runner/lifecycle-drivers-environmental.ts:1746` spreads it into `V6_PERSONA_LENSES`; `runner/scenario-library.ts:847-853` runs it via `runV6PersonaCounterfactuals`. `lat.md/v6-remediation.md:19-23` documents it. Caveat (not a finding): the lane is `proxy:true`, injects a fixed-value `CF-PERSONA-LOT`, runs only `end_phase`, and is 90 days (`persona-lanes.ts:20,131,146`), so it does not price injury prevention or count incidents.
- **WSP-7 — STILL OPEN (source-verified).** Direct read of `profit-opportunities.ts` shows certification only as a generic sale credential, not a safety lever.
- **WSP-8 — RESOLVED (re-verified).** Owner tick wrapper exists with live Night callers.
- **WSP-2/4/6 — CLOSED (re-verified).** Safety inspection tools, injury-roll inputs and status disclosure are live.
- **Bin-entry parity — CLOSED (re-verified).** Both public handlers route through `performBinEntry`.

## Now-fixed / re-verified items

- **WSP-8 — RESOLVED (source-verified).** Private `advanceOwnerWellbeingTick` (`engine/labor-system.ts`) wraps exported `advanceOwnerWellbeing` (`engine/wellbeing-system.ts`) with live Night callers.
- **WSP-2 — FIXED (source-verified).** `schedule_safety_inspection`/`complete_safety_inspection` are registered in `tools/registry/labor.ts`.
- **WSP-4 — FIXED (source-verified).** `rollInjury` folds PPE and certification into incident rolls and owner exposure; `engine/safety.ts` exports `SAFETY_INCIDENT_COST_CENTS`.
- **WSP-6 — FIXED (source-verified).** `get_safety_status` discloses PPE stock, heat/strain factors and an enabling tool through `buildObservation`.
- **Bin-entry parity — FIXED (source-verified).** `bin_entry` (`tools/registry/operations.ts`) and `manage_storage action=enter_bin` (`tools/registry/storage.ts`) both call `engine/bin-entry.ts#performBinEntry`.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 1 |
