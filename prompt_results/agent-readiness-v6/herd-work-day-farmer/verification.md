# Verification — herd-work-day farmer (54)

## Constraints honoured
No bash/tests/lint/typecheck/lat check/scripts/providers. Read/glob/grep/lat_locate/write only; writes only under `prompt_results/agent-readiness-v6/herd-work-day-farmer/`. Runtime not re-probed; no runtime-success claims.

## Documents read
- Prompt 54 in full (82 lines, HW-01/02/04/05 notes).
- Root `README.md`, `CHANGELOG.md`.
- Lat: `tool-catalog.md`, `tool-plumbing.md` in full; `livestock-systems.md` disease/husbandry sections read directly; `agent-readiness.md`/`remediation-state.md`/`code-quality-improvements.md` absent at top level (glob/lat_locate no-match — recorded, not evidence). `plans/`/`deferred/` not read.

## Source traced (existence + live callers grep-verified)
- `tools/registry/herd-work.ts#herdWorkToolEntries` vs full `engine/herd-work.ts` (schedule/weigh/trim/drench/fridge/alerts read in full).
- `vaccineEfficacy` owner + re-export; consumers: diagnostic (`herd-health-programme.ts`), husbandry (`animal-care.ts`), Night risk (`livestock-disease.ts` via stored records); `advanceHerdWorkNight` ← `createLaborSystem` line-verified.
- `drenchEfficacy` (`livestock-husbandry.ts`), `recordTreatment/withdrawalTicksRemaining` (`livestock-health.ts`), sale-gate consumption (53 audit).
- `DEFAULT_CULL_WEIGHT_KG` (`livestock-breeding.ts`), `bodyConditionScore/bcsTrend/feedHazardTrigger+LotNotice` (`livestock-depth.ts`) with tick callers, `conditionDrift` caller, `stockOperatorQualified` (`routine-husbandry.ts`), `powerAvailable` (`power-system.ts`).

## Evidence classification
Material claims source-verified; HW-04/HW-05 resolutions re-derived from callers (tick line, labor-system line, constants); HW-01/HW-02 confirmed still open by direct reading. Nothing runtime-probed.

## Not verified
No muster-day run, weight/condition magnitudes, NAV deltas, or schema-parity execution. Proposed regressions unrun. Session-cap and fridge-cliff claims are source arithmetic, labelled as such.
