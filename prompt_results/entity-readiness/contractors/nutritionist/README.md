# Nutritionist (`nutritionist`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-12-nutritionist.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically -> Partially functional technically; economic result not established.**

`SPECIALISTS.nutritionist = { label: 'Nutritionist', costCents: 12_000, lagDays: 2, accuracy: 0.82, bias: 0.10, conflict: true }` (`src/farmbench/engine/consultation.ts:52-59`) - matches the prompt.

The nutritionist is the one specialist with an explicit advice-application helper: `applyNutritionistAdvice` (`src/farmbench/engine/consultation.ts:776`), so its advice is not only prose.

Enhancement pass: all 8 stage rows re-checked against current source; no runtime probe. 7 confirmed, 1 corrected, 0 invalidated, 2 new. See [verification.md](verification.md).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Discovery | Fully functional | `SPECIALISTS`, `manage_consultation` |
| 2 | Fee/lag | Fully functional | 12,000c, 2-day reply |
| 3 | Accuracy/bias/conflict | Fully functional | 0.82 / 0.10 / conflict true |
| 4 | Topic scope | Fully functional | `nutrition` topic (`consultation.ts:163`) |
| 5 | Brief/capacity | Fully functional | shared caps and brief rules (`MAX_CONSULTATIONS = 24`, `MAX_CONSULTS_PER_SPECIALIST = 6`, `MIN_BRIEF_CHARS = 12`) |
| 6 | Advice applied | Fully functional (corrected) | `applyNutritionistAdvice` (776) mutates the herd/ration recommendation - but only after a cleared second opinion (the nutritionist is always conflicted) and after the copper gate; reply expiry is not checked (NEW-01) and the target herd is not bound to the brief (NEW-02) |
| 7 | Second opinion | Fully functional | `resolveSecondOpinion` (`:1007`, nutritionist branch `:1022`) |
| 8 | Profit/invariants | Not established | 12,000c vs improved FCR needs a run |

## Findings

No material finding.
Method: [verification.md](verification.md).

## New findings (enhancement pass)

### NEW-01 (Medium) - `apply_advice` accepts an expired nutritionist reply

- Evidence class: **source-verified**.
- File/symbol: `src/farmbench/engine/consultation.ts:776` (`applyNutritionistAdvice`); expiry stamped at `:435` and `:449-450`; freshness predicate `consultationIsFresh` at `:1136`.
- Why: the apply path checks that the reply resolved (`:790-804`), that it was not already applied (`:805-812`) and the conflict second-opinion gate (`:813-826`), but it never checks `expiresYearIndex`/`expiresDay`. Advice alerts (`:1366-1371`) and the union-rep payroll gate (`:1198-1212`, `:1230-1236`) do enforce freshness, so a 90+ day-old nutritionist reply can still become a real ration/inventory write through `manage_consultation action=apply_advice`.
- Fix: after the resolved-reply check in `applyNutritionistAdvice`, reject with `code: 'ADVICE_EXPIRED'` and `enablingTool: 'manage_consultation action=request'` when `!consultationIsFresh(record, state.clock)`.
- Positive regression: a fresh reply (day 89) still applies the ration change. Negative regression: a reply on day 91 returns `ADVICE_EXPIRED` and leaves inventory, herd feed reserve and `adviceApplied` untouched.

### NEW-02 (Medium) - Advice is applied to a herd the brief never selected

- Evidence class: **source-verified**.
- File/symbol: `src/farmbench/engine/consultation.ts:831-833`; `ConsultationRecord` `:212-259`; `manage_consultation` schema `src/farmbench/tools/registry/consultation.ts:43-60`.
- Why: `applyNutritionistAdvice` chooses `state.livestock.find((c) => c.speciesId === 'dairy_cow') ?? state.livestock[0]`. Neither the request record nor the tool schema carries a herd id, so a brief about a beef herd, a ewe flock or a sick group is applied to the dairy herd when one exists; the result names the `herdId` only after the write. Feed-lot selection is also species-agnostic: `RATION_FEED_PRODUCT_IDS` (`:753-766`) includes broiler and layer rations for any herd.
- Fix: accept an optional `herdId` on the consultation request, persist it on `ConsultationRecord`, and require `applyNutritionistAdvice` to target exactly that herd (reject `VALIDATION_ERROR` when absent or ambiguous); filter feed lots by species-appropriate ration ids.
- Positive regression: with a dairy herd and a beef herd, a brief naming the beef herd changes only the beef herd. Negative regression: an absent or unknown herd id returns a non-destructive validation error with no herd or inventory change.
