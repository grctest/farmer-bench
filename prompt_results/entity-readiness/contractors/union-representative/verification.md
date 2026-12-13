# Verification - union representative (`union_rep`)

## Method

Source-only audit of the current tree (`/workspace/farmer-bench`). No app, dispatcher, test suite, check chain or model provider was run. Fixed setup for any future probe: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Semantic `lat search` was unavailable; navigation used direct reads.

## Verified in this session (source-verified)

- `src/farmbench/engine/consultation.ts`: `SPECIALISTS.union_rep` (5,000c/1d/0.80/0.06/no conflict), `SPECIALIST_TOPICS`, caps, brief gate, `requestConsultation`, fee ledger, `advanceConsultationNight`, confidence model, `unionRepLabourAdvice`, `unionRepLabourBlock`, `resolveSecondOpinion`, `consultEnablingTool`, `cancelConsultation`.
- `src/farmbench/tools/registry/consultation.ts`: `manage_consultation`, `consult_union_rep`, `request_consultation` alias.
- `src/farmbench/tools/registry/labor-payroll.ts`: the payroll gate at 51.
- `src/farmbench/engine/workforce.ts`: `MAX_SPEND_AUTHORITY_CENTS` and its only caller.
- `src/farmbench/engine/finance-system.ts`: Night caller.
- `src/farmbench/engine/reputation.ts`: no union counterparty.
- `src/farmbench/engine/state/invariants-extra.ts`: `assertConsultationState`.
- `lat.md/information-programs.md`, `lat.md/machinery-labor.md`, `lat.md/community-welfare.md`.

## Not verified

- Runtime dispatch, reply timing and the advice draw.
- Any economic outcome (5,000c fee vs labour outcome).
- Whether a seeded 365-day run reaches a terminal state without a harness fault.

## Environment

- Workspace `/workspace/farmer-bench` readable throughout; no EIO was encountered on the paths read.
- Only files under `prompt_results/entity-readiness/contractors/union-representative/` were written.

## Evidence classes

source-verified: all findings and stage claims. committed-artifact: `lat.md/*`. runtime-probed: none. historical: prior H-1/H-2/S-02 notes (re-checked in source).
