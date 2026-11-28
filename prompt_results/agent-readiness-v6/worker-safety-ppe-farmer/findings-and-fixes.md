# Findings and fixes — worker-safety and PPE farmer

**Re-run metadata:** Re-derived by direct reads of current source at commit `b22a8a34` (2026-11-28). The prior v6 folder was committed at `265dcc16` (2026-11-27); every claimed gap was re-opened against current symbols. Prior text is retained only as **historical** lead material. No fix was applied during the audit; regression scenarios are **proposed, not executed**. Every claim is **source-verified** or **committed-artifact**; runtime behavior is **not re-probed**.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| WSP-5 | High (design) | 7 | No fixed-seed lane prices injury prevention; `V6_PERSONA_LENSES` has no safety/PPE entry and the committed reference leaves seed 1 unprofitable (source-verified + committed-artifact). | src/farmbench/runner/lifecycle-drivers-environmental.ts:1589; src/farmbench/engine/scoring.ts#scoreFarmRun | committed-artifact + source-verified | Add a lane comparing a certified+PPE crew against an unprotected crew on a published-profitable seed, measuring NAV/cash and incident counts with `proxy:false`. | Protected arm has higher terminal NAV and fewer incidents than the control arm. | Both arms settle identically because injuries are advisory-only (regression guard). |
| WSP-7 | Low | 1,7 | No safety/PPE entry in the opportunity catalog, so no enabling opportunity points the agent at certification or PPE levers (source-verified). | src/farmbench/engine/profit-opportunities.ts (no safety case); src/farmbench/engine/observe-alerts.ts#noticeEnablingTool | source-verified | Add an opportunity whose prerequisites are an uncertified operator or zero PPE stock, naming `train_worker`/`buy_ppe` with a state-derived relevance score. | Observation lists a safety opportunity before a known high-heat window. | The opportunity slice never mentions safety even with zero PPE stock. |

## Re-statused prior findings

- WSP-5 — STILL OPEN (source-verified + committed-artifact). No safety lane in `V6_PERSONA_LENSES` after the 2026-11-28 commits.
- WSP-7 — STILL OPEN (source-verified). Direct search of `profit-opportunities.ts` shows certification only as a generic sale credential, not a safety lever.
- WSP-8 — RESOLVED (re-verified). Owner tick wrapper now exists with live callers.
- WSP-2/4/6 — CLOSED (re-verified). Safety inspection tools, injury-roll inputs and status disclosure are live.

## Now-fixed / re-verified items

- **WSP-8 — RESOLVED (re-verified, source-verified).** The stale 'absent' claim is false: a private `advanceOwnerWellbeingTick` exists at `src/farmbench/engine/labor-system.ts:386` with callers at `:760` and `:1254`, wrapping exported `advanceOwnerWellbeing` (`wellbeing-system.ts:73`). Residual drift is path-only.
- **WSP-2 — FIXED (re-verified, source-verified).** `schedule_safety_inspection`/`complete_safety_inspection` are registered at `src/farmbench/tools/registry/labor.ts:2083,2161`.
- **WSP-4 — FIXED (re-verified, source-verified).** `rollInjury` folds PPE and certification into incident rolls (`labor-system.ts:194-220`) and owner exposure (`labor-system.ts:360`); `engine/safety.ts` now also exports `SAFETY_INCIDENT_COST_CENTS`.
- **WSP-6 — FIXED (re-verified, source-verified).** `get_safety_status` discloses `ppeStock`, `heatFactor`, `strainExposure` and `enablingTool` through `buildObservation`.
- **Bin-entry parity — FIXED (re-verified, source-verified).** `bin_entry` (`registry/operations.ts`) and `manage_storage action=enter_bin` (`registry/storage.ts:549`) both call `engine/bin-entry.ts#performBinEntry:160`.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 0 |
| Low | 1 |
