# Stage 6 - Quality of service and enabling-tool gates

Fixed audit parameters: seed `farmbench-audit-nutritionist-01` · ruleset `realism_v1` ·
canonical `standard` opening · 365-day horizon · runtime **not re-probed**.

## Scope

Are the 12-character brief, `nutrition` scope and out-of-scope `VALIDATION_ERROR`
enforced? Is the conflict surfaced before accepting `treat`/`change_plan`? Does a ration
change respect feed inventory and enabled tools? Can a caller-supplied diagnosis bypass
the gates?

## Evidence matrix

| Gate | Evidence | Result | Class |
|---|---|---|---|
| Brief floor | `trimmed.length < MIN_BRIEF_CHARS` -> `VALIDATION_ERROR` (`consultation.ts:412-415`) | Pass | source-verified |
| Topic scope | `SPECIALIST_TOPICS[nutritionist]` is `['nutrition']`; a mismatched topic returns `VALIDATION_ERROR` with field/reason (`:386-398`) | Pass | source-verified |
| Conflict surfaced | Alert message appends `(conflict disclosed)` (`:1492`); status carries `conflictOfInterest`/`conflictNoted` (`registry/consultation.ts:265-266`); apply refuses without a cleared second opinion (`consultation.ts:877-890`) | Pass | source-verified |
| Conflict changes reply | Suggestion is not held for a conflicted nutrition reply; the crop topic is the only override (NUT-H3) | Gap | source-verified |
| Feed inventory | Apply requires at least one backed feed lot (`INSUFFICIENT_INVENTORY`, `:912-919`) and a whole kilogram (`:992-999`) | Pass | source-verified |
| Ration completeness | Apply does not call `evaluateRation`; the normal feed tool refuses incomplete rations (`registry-livestock.ts:640-675`) (NUT-H2) | Gap | source-verified |
| Enabled tools | Apply requires only `manage_consultation`; it does not invoke a second tool and does not bypass a domain prerequisite | Pass | source-verified |
| Caller diagnosis | `applyNutritionistAdvice(state, consultationId)` accepts no herd, ration, product or dose from the caller (`:840-843`) | Pass | source-verified |

## Full trace

1. Request-side gates are all in `requestConsultation` and precede any charge.
2. The reply records the conflict but does not force verification for nutrition (only
   crop), so a `treat` suggestion can be shown with `conflictNoted: true`.
3. The apply tool takes only a consultation id. It resolves the herd from state, selects
   feed lots from inventory, and gates mineral lots through `assessCopperRisk`.
4. Because the herd and lots are engine-chosen, the agent cannot aim the advice - but
   neither can it bypass a gate with a forged diagnosis. The missing gate is the ration
   completeness/hazard check the normal feed path has.

## Findings

- **NUT-H3** (High): conflict does not change the advertised suggestion.
- **NUT-H2** (High): ration completeness/hazard gates bypassed.
- **NUT-M1** (Medium): mineral flags cleared without mineral supply.

## Stage result

**Partial.** Scope, brief and caller-trust gates pass; the conflict is surfaced but not
allowed to change the recommendation, and the ration application skips the feed-quality
gate.
