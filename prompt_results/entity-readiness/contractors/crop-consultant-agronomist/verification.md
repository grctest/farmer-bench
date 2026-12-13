# Verification - crop consultant / agronomist (`agronomist`)

## Method

Source-only audit of the current tree (`/workspace/farmer-bench`). No app, dispatcher, test suite, check chain or model provider was run. Fixed setup for any future probe: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Semantic `lat search` was unavailable; navigation used direct reads.

## Verified in this session (source-verified)

- `src/farmbench/engine/consultation.ts`: `SPECIALISTS.agronomist` (15,000c/3d/0.86/0.12/conflict), `SPECIALIST_TOPICS`, caps, brief gate, `requestConsultation`, fee ledger, standing updates, `advanceConsultationNight`, confidence/suggestion model, conflict override, `resolveSecondOpinion`, `consultEnablingTool`, `cancelConsultation`.
- `src/farmbench/tools/registry/consultation.ts`: `manage_consultation`, status catalog, `request_consultation` alias.
- `src/farmbench/tools/registry.ts`: alias registration; `TOOL_REGISTRY`.
- `src/farmbench/engine/finance-system.ts`: Night caller.
- `src/farmbench/tools/registry/field-work.ts`: `spray_field`, `scout_field`, `record_crop_plan`, and the `sprayThresholdBlock` call.
- `src/farmbench/tools/registry/field-work-resistance.ts`: `sprayThresholdBlock`, the agronomist conflict-verification hold.
- `src/farmbench/engine/info-network.ts`: `PUBLISHED_ADVICE_SOURCES`, `crop_consultant`, `adviceConflictDiscount`.
- `src/farmbench/engine/reputation.ts`: `COUNTERPARTY`, price/terms multipliers.
- `src/farmbench/engine/state/invariants-extra.ts`: `assertConsultationState`.
- `src/farmbench/engine/observe-views.ts`: consultation alerts in observation.
- `lat.md/information-programs.md`, `lat.md/precision-agronomy.md`, `lat.md/crop-operations.md`.

## Corrected prior claims

- AGR-05 (declared conflict does not force a second opinion) is confirmed but narrower than stated: conflicted `treat`/`change_plan` replies ARE converted to `seek_second_opinion` and ARE held at spray; `investigate`/`no_action` and plan changes are not (AGR-03).
- S-02 is resolved (standing -1 on cancel mirrors +1 on booking).
- S-04 remains, now with an explicit forfeiture notice (AGR-02).

## Not verified

- Runtime dispatch, reply timing and the advice draw.
- Any economic outcome (15,000c fee vs avoided crop loss).
- Whether a seeded run reaches a terminal state without a harness fault.

## Environment

- Workspace `/workspace/farmer-bench` readable throughout; no EIO was encountered on the paths read.
- Only files under `prompt_results/entity-readiness/contractors/crop-consultant-agronomist/` were written.

## Evidence classes

source-verified: all findings and stage claims. committed-artifact: `lat.md/*`. runtime-probed: none. historical: prior S-01/S-04/AGR-05 notes (re-checked in source).
