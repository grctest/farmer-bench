# Verification - nutritionist (`nutritionist`)

## Method

Source-only audit of the current tree (`/workspace/farmer-bench`). No app, dispatcher, test suite, check chain or model provider was run. Fixed setup for any future probe: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Semantic `lat search` was unavailable; navigation used direct reads.

## Verified in this session (source-verified)

- `src/farmbench/engine/consultation.ts`: `SPECIALISTS.nutritionist` (12,000c/2d/0.82/0.10/conflict), `SPECIALIST_TOPICS`, caps, brief gate, `requestConsultation`, fee ledger, standing updates, `advanceConsultationNight`, confidence/suggestion model, `applyNutritionistAdvice` (herd/lot selection, copper gate, take size, ration write), `resolveSecondOpinion`, `consultEnablingTool`, `cancelConsultation`.
- `src/farmbench/tools/registry/consultation.ts`: `manage_consultation` actions incl. `apply_advice`; `request_consultation` alias.
- `src/farmbench/tools/registry.ts`: alias registration.
- `src/farmbench/engine/finance-system.ts`: Night caller.
- `src/farmbench/engine/livestock-nutrition.ts`: `assessCopperRisk`.
- `src/farmbench/engine/reputation.ts`: `COUNTERPARTY`, multipliers.
- `src/farmbench/engine/state/invariants-extra.ts`: `assertConsultationState`.
- `src/farmbench/engine/scoring.ts`: NAV buckets include herd feed reserve.
- `lat.md/information-programs.md`, `lat.md/livestock-systems.md`.

## Corrected prior claims

- NUT-05 ("copper gate live and enforced") is only partly true: the gate runs, but at a fixed 1 kg assessment (NUT-03).
- S-02 is resolved (cancel -1 mirrors +1).
- S-01 and S-04 remain (NUT-04, NUT-07), with the forfeiture now disclosed by notice.

## Not verified

- Runtime dispatch, reply timing and the advice draw.
- Any economic outcome (12,000c fee plus ration value vs production gain).
- Whether a seeded run reaches a terminal state without a harness fault.

## Environment

- Workspace `/workspace/farmer-bench` readable throughout; no EIO was encountered on the paths read.
- Only files under `prompt_results/entity-readiness/contractors/nutritionist/` were written.

## Evidence classes

source-verified: all findings and stage claims. committed-artifact: `lat.md/*`. runtime-probed: none. historical: prior S-01/S-04/NUT-05 notes (re-checked in source).
