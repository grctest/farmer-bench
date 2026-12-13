# Verification - veterinarian (`vet`)

## Method

Source-only audit of the current tree (`/workspace/farmer-bench`). No app, dispatcher, test suite, check chain or model provider was run. Fixed setup for any future probe: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Semantic `lat search` was unavailable; navigation used direct reads.

## Verified in this session (source-verified)

- `src/farmbench/engine/consultation.ts`: `SPECIALISTS` (vet 25,000c/2d/0.90/0.04/no conflict), `SPECIALIST_TOPICS`, `MAX_CONSULTATIONS` (24), `MAX_CONSULTS_PER_SPECIALIST` (6), `MIN_BRIEF_CHARS` (12), `STALE_ADVICE_DAYS` (90), `requestConsultation` (306), `advanceConsultationNight` (527), `resolveSecondOpinion` (1007), `consultEnablingTool` (1112), `unionRepLabourAdvice` (1176), `contractReviewFor` (1250), `cancelConsultation` (1412), `vetConsultStanding` (1532).
- `src/farmbench/tools/registry/consultation.ts`: `manage_consultation`, `consult_union_rep`, `request_consultation` alias.
- `src/farmbench/tools/registry.ts`: alias included in `TOOL_REGISTRY` (1066).
- `src/farmbench/engine/finance-system.ts`: `advanceConsultationNight` in the Night composer (196).
- `src/farmbench/engine/livestock/call-vet.ts`: `callVetLivestock`, 8,000c fee, script gate, healthy-herd refusal, disease clear, +10 health, standing +1.
- `src/farmbench/tools/registry/animal-care.ts`: `issue_vet_script` (1510), `euthanize_livestock` (1577), `husbandry_task` (344).
- `src/farmbench/engine/livestock-husbandry.ts`: `VET_SCRIPT_VALID_DAYS` (1133), `vetScriptFor` (1140), `issueVetScriptForState` (1156).
- `src/farmbench/tools/livestock/registry-livestock-husbandry.ts`: `call_vet` handler (1588), pregnancy check (671), assisted birth (762), routine procedures (1373).
- `src/farmbench/engine/care.ts`: `CARE_TASK_SPECS` (58).
- `src/farmbench/engine/herd-health-programme.ts`: `HEALTH_TASKS` (24).
- `src/farmbench/engine/advanced-reproduction.ts`: `SYNC_PROTOCOLS` (52), `EMBRYO_TRANSFER_COST_CENTS` (77), `transferEmbryo` (361).
- `src/farmbench/engine/reputation.ts`: `COUNTERPARTY` (18), multipliers (108-129).
- `src/farmbench/engine/state/invariants-extra.ts`: `assertConsultationState` (1438).
- `lat.md/information-programs.md`, `lat.md/livestock-systems.md`, `lat.md/community-welfare.md`.

## Corrected prior claims

- S-03 ("no ready-reply advisory alert for most specialists") does not reproduce in the current source: `consultationAlerts` emits both pending and resolved-advice events for the vet (`consultation.ts:1329-1390`) and `CONSULT_REPLY_READY` is emitted at Night (`:683-694`). The remaining vet observability gap is VET-09 (the pending alert names `call_vet` too early).
- S-04 (silent forfeiture on cancel) is now disclosed by the `CONSULTATION_CANCELLED` notice, but the forfeiture itself remains (VET-02).

## Not verified

- Runtime dispatch, reply timing and the advice-quality draw.
- Any economic outcome (consult fee vs avoided herd loss).
- Whether a seeded run can reach a terminal state without a harness fault.

## Environment

- Workspace `/workspace/farmer-bench` readable throughout; no EIO was encountered on the paths read.
- Only files under `prompt_results/entity-readiness/contractors/veterinarian/` were written.

## Evidence classes

source-verified: all findings and stage claims. committed-artifact: `lat.md/*`. runtime-probed: none. historical: prior S-01/S-03/S-04 notes (re-checked in source).
