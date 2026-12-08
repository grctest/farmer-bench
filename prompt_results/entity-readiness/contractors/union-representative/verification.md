# Verification - union representative

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/consultation.ts`: `SPECIALISTS.union_rep` (5,000c, 1 day, 0.80, 0.06, no conflict) at `:76-83`; `SPECIALIST_TOPICS.union_rep = ['labour']` (`:166`); shared caps (`MAX_CONSULTATIONS = 24`, per-specialist 6), `MIN_BRIEF_CHARS = 12`, 90-day staleness/duplicate windows, `advanceConsultationNight`, `resolveSecondOpinion`, `consultEnablingTool`, `unionRepLabourAdvice` (`:1176`) and `unionRepLabourBlock` (`:1222`).
- `src/farmbench/tools/registry/consultation.ts`: single `manage_consultation` entry.

## Not verified

- The exact wage/working-condition deliverable content.
- Any economic outcome (no probe).

## Enhancement pass

Re-verified against current source; no runtime probe. Fixed setup if runtime were probed: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days; runtime was not re-probed.

- Corrected: the Method's "single `manage_consultation` entry" is stale. Current source registers `manage_consultation` (`tools/registry/consultation.ts:35-308`), the dedicated `consult_union_rep` (`:309-364`) and the `request_consultation` alias (`:379-396`). This is a Low-severity stale reference, not a defect in the union-rep loop.
- Re-verified: union-rep requests and cancellations are standing-neutral in source - no `adjustReputation` for `union_rep` in `requestConsultation` (`consultation.ts:477-509`) or `cancelConsultation` (`:1490-1523`) - while the 5,000c fee posts once (`:452-476`) and is refunded on cancel (`:1424-1461`).
- Re-verified: `unionRepLabourAdvice` (`:1176-1213`) and `unionRepLabourBlock` (`:1222-1247`) enforce freshness and confidence for `pay_payroll` (`tools/registry/labor-payroll.ts:51-62`), and `advanceConsultationNight` resolves the 1-day reply (`:527-722`).
- Corrected: stage 6 - the advice is not just "advisory through the Night reply"; it gates payroll, and stage 4 scope is the single `labour` topic.
- New: the gate does not cover other wage-changing tools (NEW-01).
- Queries used: grep `unionRepLabourBlock|unionRepLabourAdvice`, `wagesPayableCents`, `MAX_SPEND_AUTHORITY_CENTS`, `nutritionist|union_rep`; reads of `engine/consultation.ts` (1-260, 260-460, 460-800, 1140-1616), `tools/registry/consultation.ts`, `tools/registry/labor-payroll.ts:1-120`, `tools/registry/labor.ts:1909-2038`, `engine/workforce.ts:820-880` and `lat.md/information-programs.md#Professional consultations`.
- Evidence classes: every enhancement claim is source-verified; none is runtime-probed.
